"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { businessMessage } from "@/core/errors/business-errors";
import { err, ok, type Result } from "@/core/result/result";
import { notifyUsersWithPush } from "@/features/notifications/service";

export type TournamentActionState = {
  status: "idle" | "success" | "error";
  message: string;
};
import {
  buildKnockoutRounds,
  buildLeagueFixture,
  type TournamentStatus,
} from "@/features/tournaments/utils";
import { createClient } from "@/lib/supabase/server";

function revalidateTournament(id?: string) {
  revalidatePath("/torneos");
  revalidatePath("/panel/torneos");
  if (id) {
    revalidatePath(`/torneos/${id}`);
    revalidatePath(`/panel/torneos/${id}`);
  }
}

const createTournamentSchema = z.object({
  venueId: z.string().uuid("Elegí un complejo válido."),
  name: z.string().trim().min(3, "Ingresá un nombre de al menos 3 caracteres.").max(100),
  description: z.string().trim().max(600).optional().default(""),
  format: z.enum(["f5", "f7", "f8", "f11"]).default("f5"),
  tournamentType: z.enum(["knockout", "league"]),
  maxTeams: z.coerce.number().int().min(2).max(64).default(8),
  entryFee: z.coerce.number().int().min(0).default(0),
  prizeDescription: z.string().trim().max(240).optional().default(""),
  startsOn: z.string().trim().optional().default(""),
  endsOn: z.string().trim().optional().default(""),
  status: z.enum(["draft", "open"]).default("open"),
});

export async function createTournament(
  _prev: TournamentActionState,
  formData: FormData,
): Promise<TournamentActionState> {
  const parsed = createTournamentSchema.safeParse({
    venueId: formData.get("venueId"),
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    format: formData.get("format") ?? "f5",
    tournamentType: formData.get("tournamentType") ?? "knockout",
    maxTeams: formData.get("maxTeams") ?? 8,
    entryFee: formData.get("entryFee") ?? 0,
    prizeDescription: formData.get("prizeDescription") ?? "",
    startsOn: formData.get("startsOn") ?? "",
    endsOn: formData.get("endsOn") ?? "",
    status: formData.get("status") ?? "open",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Revisá los datos del torneo.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: "error", message: "Tu sesión venció. Volvé a entrar." };
  }

  const { data, error } = await supabase
    .from("tournaments")
    .insert({
      venue_id: parsed.data.venueId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      format: parsed.data.format,
      tournament_type: parsed.data.tournamentType,
      max_teams: parsed.data.maxTeams,
      entry_fee: parsed.data.entryFee,
      prize_description: parsed.data.prizeDescription || null,
      starts_on: parsed.data.startsOn || null,
      ends_on: parsed.data.endsOn || null,
      status: parsed.data.status,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { status: "error", message: businessMessage(error ?? new Error("insert_failed")) };
  }

  revalidateTournament(data.id);
  redirect(`/panel/torneos/${data.id}`);
}

export async function updateTournamentStatus(
  tournamentId: string,
  status: TournamentStatus,
): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(tournamentId).success) {
    return err("Torneo inválido.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tournaments")
    .update({ status })
    .eq("id", tournamentId);

  if (error) return err(businessMessage(error));
  revalidateTournament(tournamentId);
  return ok(null);
}

export async function deleteTournament(
  tournamentId: string,
): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(tournamentId).success) {
    return err("Torneo inválido.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("tournaments")
    .delete()
    .eq("id", tournamentId);

  if (error) return err(businessMessage(error));
  revalidateTournament();
  return ok(null);
}

export async function registerTeamForTournament(
  tournamentId: string,
  teamId: string,
): Promise<Result<null>> {
  if (
    !z.string().uuid().safeParse(tournamentId).success ||
    !z.string().uuid().safeParse(teamId).success
  ) {
    return err("Datos inválidos.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para inscribir a tu equipo.");

  const [{ data: tournament }, { data: team }] = await Promise.all([
    supabase
      .from("tournaments")
      .select("id, name, venue_id, status, max_teams")
      .eq("id", tournamentId)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id, name")
      .eq("id", teamId)
      .maybeSingle(),
  ]);

  if (!tournament) return err("No encontramos ese torneo.");
  if (tournament.status !== "open") {
    return err("La inscripción a este torneo no está abierta.");
  }

  const { error } = await supabase.from("tournament_teams").insert({
    tournament_id: tournamentId,
    team_id: teamId,
    registered_by: user.id,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") {
      return err("Este equipo ya está inscripto en el torneo.");
    }
    return err(businessMessage(error));
  }

  // Avisar al staff del complejo
  const { data: staffRows } = await supabase
    .from("venue_staff")
    .select("profile_id")
    .eq("venue_id", tournament.venue_id);

  const staffIds = (staffRows ?? []).map((s) => s.profile_id);
  if (staffIds.length > 0) {
    await notifyUsersWithPush({
      profileIds: staffIds,
      kind: "tournament_registration",
      title: `Nueva inscripción · ${tournament.name}`,
      body: `${team?.name ?? "Un equipo"} pidió inscribirse al torneo.`,
      href: `/panel/torneos/${tournamentId}`,
    });
  }

  revalidateTournament(tournamentId);
  return ok(null);
}

export async function withdrawTeamFromTournament(
  tournamentId: string,
  teamId: string,
): Promise<Result<null>> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tournament_teams")
    .delete()
    .eq("tournament_id", tournamentId)
    .eq("team_id", teamId)
    .eq("status", "pending");

  if (error) return err(businessMessage(error));
  revalidateTournament(tournamentId);
  return ok(null);
}

export async function respondTournamentTeam(
  tournamentId: string,
  entryId: string,
  approve: boolean,
): Promise<Result<null>> {
  const supabase = await createClient();

  const { data: entry } = await supabase
    .from("tournament_teams")
    .select("id, team_id, registered_by, teams(name), tournaments(name, max_teams)")
    .eq("id", entryId)
    .eq("tournament_id", tournamentId)
    .maybeSingle();

  if (!entry) return err("No encontramos esa inscripción.");

  const tournamentObj = Array.isArray(entry.tournaments)
    ? entry.tournaments[0]
    : entry.tournaments;
  const teamObj = Array.isArray(entry.teams) ? entry.teams[0] : entry.teams;

  if (approve && tournamentObj?.max_teams) {
    const { count } = await supabase
      .from("tournament_teams")
      .select("id", { count: "exact", head: true })
      .eq("tournament_id", tournamentId)
      .eq("status", "approved");

    if ((count ?? 0) >= tournamentObj.max_teams) {
      return err("Ya se alcanzó el cupo máximo de equipos aprobados.");
    }
  }

  const nextStatus = approve ? "approved" : "rejected";
  const { error } = await supabase
    .from("tournament_teams")
    .update({ status: nextStatus })
    .eq("id", entryId);

  if (error) return err(businessMessage(error));

  if (entry.registered_by) {
    await notifyUsersWithPush({
      profileIds: [entry.registered_by],
      kind: approve ? "tournament_approved" : "tournament_rejected",
      title: approve
        ? `¡Inscripción aprobada! · ${tournamentObj?.name ?? "Torneo"}`
        : `Inscripción no aprobada · ${tournamentObj?.name ?? "Torneo"}`,
      body: approve
        ? `${teamObj?.name ?? "Tu equipo"} ya está confirmado en el torneo.`
        : `${teamObj?.name ?? "Tu equipo"} no pudo ser confirmado en este torneo.`,
      href: `/torneos/${tournamentId}`,
    });
  }

  revalidateTournament(tournamentId);
  return ok(null);
}

export async function generateTournamentFixture(
  tournamentId: string,
): Promise<Result<null>> {
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, tournament_type")
    .eq("id", tournamentId)
    .maybeSingle();

  if (!tournament) return err("No encontramos ese torneo.");

  const { data: approvedTeams } = await supabase
    .from("tournament_teams")
    .select("team_id, seed")
    .eq("tournament_id", tournamentId)
    .eq("status", "approved")
    .order("seed", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  const teamIds = (approvedTeams ?? []).map((t) => t.team_id);
  if (teamIds.length < 2) {
    return err("Necesitás al menos 2 equipos aprobados para generar el fixture.");
  }

  // Borrar partidos previos si el organizador regenera el fixture
  await supabase
    .from("tournament_matches")
    .delete()
    .eq("tournament_id", tournamentId);

  if (tournament.tournament_type === "league") {
    const planned = buildLeagueFixture(teamIds);
    const { error } = await supabase.from("tournament_matches").insert(
      planned.map((m) => ({
        tournament_id: tournamentId,
        round: m.round,
        match_order: m.matchOrder,
        home_team_id: m.homeTeamId,
        away_team_id: m.awayTeamId,
        status: "scheduled",
      })),
    );
    if (error) return err(businessMessage(error));
  } else {
    const { totalRounds, firstRoundPairs } = buildKnockoutRounds(teamIds);

    // Crear de la Final hacia atrás para conocer el next_match_id de cada ronda
    const roundMatchIds = new Map<number, string[]>();

    for (let round = totalRounds; round >= 1; round -= 1) {
      const count = 2 ** (totalRounds - round);
      const nextRoundIds = roundMatchIds.get(round + 1) ?? [];

      const rows = Array.from({ length: count }).map((_, idx) => {
        const isFirstRound = round === 1;
        const pair = isFirstRound ? firstRoundPairs[idx] : undefined;
        const homeTeamId = pair?.homeTeamId ?? null;
        const awayTeamId = pair?.awayTeamId ?? null;
        const isBye =
          isFirstRound &&
          ((homeTeamId !== null && awayTeamId === null) ||
            (homeTeamId === null && awayTeamId !== null));

        const nextMatchId =
          round < totalRounds ? (nextRoundIds[Math.floor(idx / 2)] ?? null) : null;
        const nextMatchSlot =
          round < totalRounds ? (idx % 2 === 0 ? "home" : "away") : null;

        return {
          tournament_id: tournamentId,
          round,
          match_order: idx,
          home_team_id: homeTeamId,
          away_team_id: awayTeamId,
          winner_team_id: isBye ? (homeTeamId ?? awayTeamId) : null,
          next_match_id: nextMatchId,
          next_match_slot: nextMatchSlot,
          status: isBye ? "bye" : "scheduled",
        };
      });

      const { data: inserted, error } = await supabase
        .from("tournament_matches")
        .insert(rows)
        .select("id, match_order, status, winner_team_id, next_match_id, next_match_slot");

      if (error || !inserted) {
        return err(businessMessage(error ?? new Error("bracket_failed")));
      }

      inserted.sort((a, b) => a.match_order - b.match_order);
      roundMatchIds.set(
        round,
        inserted.map((r) => r.id),
      );

      // Si hay byes en ronda 1, avanzar al equipo automáticamente a ronda 2
      if (round === 1) {
        for (const m of inserted) {
          if (m.status === "bye" && m.winner_team_id && m.next_match_id && m.next_match_slot) {
            await supabase
              .from("tournament_matches")
              .update(
                m.next_match_slot === "home"
                  ? { home_team_id: m.winner_team_id }
                  : { away_team_id: m.winner_team_id },
              )
              .eq("id", m.next_match_id);
          }
        }
      }
    }
  }

  await supabase
    .from("tournaments")
    .update({ status: "in_progress" })
    .eq("id", tournamentId);

  revalidateTournament(tournamentId);
  return ok(null);
}

export async function recordTournamentMatchResult(input: {
  tournamentId: string;
  matchId: string;
  homeScore: number;
  awayScore: number;
  winnerTeamId?: string | null;
}): Promise<Result<null>> {
  const { tournamentId, matchId, homeScore, awayScore } = input;
  if (
    !Number.isInteger(homeScore) ||
    !Number.isInteger(awayScore) ||
    homeScore < 0 ||
    awayScore < 0
  ) {
    return err("Ingresá goles válidos (0 o más).");
  }

  const supabase = await createClient();
  const [{ data: tournament }, { data: match }] = await Promise.all([
    supabase
      .from("tournaments")
      .select("id, tournament_type")
      .eq("id", tournamentId)
      .maybeSingle(),
    supabase
      .from("tournament_matches")
      .select(
        "id, home_team_id, away_team_id, next_match_id, next_match_slot",
      )
      .eq("id", matchId)
      .eq("tournament_id", tournamentId)
      .maybeSingle(),
  ]);

  if (!tournament || !match) return err("No encontramos ese partido.");
  if (!match.home_team_id || !match.away_team_id) {
    return err("Todavía faltan definir los equipos de este cruce.");
  }

  let winnerTeamId: string | null = null;
  if (homeScore > awayScore) {
    winnerTeamId = match.home_team_id;
  } else if (awayScore > homeScore) {
    winnerTeamId = match.away_team_id;
  } else if (tournament.tournament_type === "knockout") {
    if (
      input.winnerTeamId !== match.home_team_id &&
      input.winnerTeamId !== match.away_team_id
    ) {
      return err("En eliminación directa, si hay empate elegí quién ganó por penales.");
    }
    winnerTeamId = input.winnerTeamId;
  }

  const { error } = await supabase
    .from("tournament_matches")
    .update({
      home_score: homeScore,
      away_score: awayScore,
      winner_team_id: winnerTeamId,
      status: "played",
    })
    .eq("id", matchId);

  if (error) return err(businessMessage(error));

  // Avanzar ganador a la siguiente ronda en eliminación directa
  if (
    tournament.tournament_type === "knockout" &&
    winnerTeamId &&
    match.next_match_id &&
    match.next_match_slot
  ) {
    await supabase
      .from("tournament_matches")
      .update(
        match.next_match_slot === "home"
          ? { home_team_id: winnerTeamId }
          : { away_team_id: winnerTeamId },
      )
      .eq("id", match.next_match_id);
  }

  // Si en knockout se jugó la final (sin next_match_id), cerrar torneo automáticamente
  if (
    tournament.tournament_type === "knockout" &&
    winnerTeamId &&
    !match.next_match_id
  ) {
    await supabase
      .from("tournaments")
      .update({ status: "completed" })
      .eq("id", tournamentId);
  }

  revalidateTournament(tournamentId);
  return ok(null);
}

export async function scheduleTournamentMatch(input: {
  tournamentId: string;
  matchId: string;
  courtId: string | null;
  scheduledAt: string | null;
}): Promise<Result<null>> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tournament_matches")
    .update({
      court_id: input.courtId || null,
      scheduled_at: input.scheduledAt || null,
    })
    .eq("id", input.matchId)
    .eq("tournament_id", input.tournamentId);

  if (error) return err(businessMessage(error));
  revalidateTournament(input.tournamentId);
  return ok(null);
}
