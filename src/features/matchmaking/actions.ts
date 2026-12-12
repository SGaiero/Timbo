"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { businessMessage } from "@/core/errors/business-errors";
import type { FormState } from "@/core/forms/form-state";
import { err, ok, type Result } from "@/core/result/result";
import { argentinaLocalToIso } from "@/core/utils/datetime";
import {
  searchTeamsForChallenge,
  type TeamSearchResult,
} from "@/features/matchmaking/data/queries";
import { createClient } from "@/lib/supabase/server";

function fail(error: unknown): FormState {
  return { status: "error", message: businessMessage(error as never) };
}

function revalidateChallenges(challengeId?: string) {
  revalidatePath("/buscar-partido");
  revalidatePath("/inicio");
  if (challengeId) revalidatePath(`/buscar-partido/${challengeId}`);
}

const createChallengeSchema = z.object({
  teamId: z.string().uuid(),
  cityId: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().positive("Elegí una ciudad").optional(),
  ),
  windowStart: z.string().min(10),
  windowEnd: z.string().min(10),
  bookingId: z.string().uuid().optional(),
  splitCost: z.coerce.boolean(),
  visibility: z.enum(["public", "private"]),
  notes: z.string().trim().max(400).optional(),
});

export async function createChallenge(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createChallengeSchema.safeParse({
    teamId: formData.get("teamId"),
    cityId: formData.get("cityId"),
    windowStart: formData.get("windowStart"),
    windowEnd: formData.get("windowEnd"),
    bookingId: formData.get("bookingId") || undefined,
    splitCost: formData.get("splitCost") === "on",
    visibility: formData.get("visibility") === "private" ? "private" : "public",
    notes: formData.get("notes") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Iniciá sesión para continuar." };

  let windowStart: string | null = null;
  let windowEnd: string | null = null;
  let cityId = parsed.data.cityId;

  if (parsed.data.bookingId) {
    const [{ data: booking }, { data: team }] = await Promise.all([
      supabase
        .from("bookings")
        .select("team_id,starts_at,ends_at,status,courts(format,venues(city_id))")
        .eq("id", parsed.data.bookingId)
        .maybeSingle(),
      supabase
        .from("teams")
        .select("format")
        .eq("id", parsed.data.teamId)
        .maybeSingle(),
    ]);

    if (!booking) {
      return { status: "error", message: "No encontramos esa reserva." };
    }
    if (booking.team_id !== parsed.data.teamId) {
      return {
        status: "error",
        message: "La reserva elegida no pertenece a ese equipo.",
      };
    }
    if (!["pending", "confirmed"].includes(booking.status)) {
      return { status: "error", message: "Esa reserva ya no está vigente." };
    }
    if (booking.courts && team && booking.courts.format !== team.format) {
      return {
        status: "error",
        message: "El formato de la cancha no coincide con el del equipo.",
      };
    }

    windowStart = booking.starts_at;
    windowEnd = booking.ends_at;
    cityId = booking.courts?.venues?.city_id ?? cityId;
  } else {
    windowStart = argentinaLocalToIso(parsed.data.windowStart);
    windowEnd = argentinaLocalToIso(parsed.data.windowEnd);
    if (!windowStart || !windowEnd) {
      return { status: "error", message: "Fecha u hora inválida." };
    }
    if (new Date(windowEnd) <= new Date(windowStart)) {
      return {
        status: "error",
        message: "La franja debe terminar después de empezar.",
      };
    }
  }

  if (!cityId) {
    return { status: "error", message: "Elegí la ciudad del partido." };
  }

  const { data, error } = await supabase
    .from("challenges")
    .insert({
      team_id: parsed.data.teamId,
      created_by: user.id,
      city_id: cityId,
      window_start: windowStart,
      window_end: windowEnd,
      split_cost: parsed.data.splitCost,
      visibility: parsed.data.visibility,
      ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
    })
    .select("id")
    .single();

  if (error) return fail(error);

  if (parsed.data.bookingId && data) {
    const { error: attachError } = await supabase.rpc(
      "attach_booking_to_challenge",
      {
        p_challenge_id: data.id,
        p_booking_id: parsed.data.bookingId,
      },
    );

    if (attachError) {
      await supabase.rpc("cancel_challenge", { p_challenge_id: data.id });
      return fail(attachError);
    }
  }

  revalidateChallenges();
  if (data)
    redirect(
      `/buscar-partido/${data.id}${
        parsed.data.visibility === "private" ? "#invitar" : "#cancha"
      }`,
    );
  return {
    status: "success",
    message:
      parsed.data.visibility === "private"
        ? "Partido privado creado. Invitá al rival desde la app o compartí el link."
        : "Partido publicado.",
  };
}

export async function attachBooking(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const challengeId = String(formData.get("challengeId") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!challengeId || !bookingId) {
    return { status: "error", message: "Elegí una reserva." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("attach_booking_to_challenge", {
    p_challenge_id: challengeId,
    p_booking_id: bookingId,
  });

  if (error) return fail(error);

  revalidateChallenges(challengeId);
  return {
    status: "success",
    message:
      data?.status === "matched"
        ? "Reserva vinculada. ¡Partido cerrado!"
        : "Reserva vinculada al partido.",
  };
}

export async function applyToChallenge(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const challengeId = String(formData.get("challengeId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  if (!challengeId || !teamId) {
    return { status: "error", message: "Elegí con qué equipo postularte." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("apply_to_challenge", {
    p_challenge_id: challengeId,
    p_team_id: teamId,
    ...(message ? { p_message: message } : {}),
  });

  if (error) return fail(error);

  revalidateChallenges(challengeId);
  return { status: "success", message: "Postulación enviada. Ahora esperá respuesta." };
}

export async function respondApplication(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const applicationId = String(formData.get("applicationId") ?? "");
  const challengeId = String(formData.get("challengeId") ?? "");
  const accept = formData.get("accept") === "true";
  if (!applicationId) return { status: "error", message: "Postulación inválida." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_application", {
    p_application_id: applicationId,
    p_accept: accept,
  });

  if (error) return fail(error);

  revalidateChallenges(challengeId || undefined);
  return {
    status: "success",
    message: accept ? "Postulación aceptada. ¡Partido cerrado!" : "Postulación rechazada.",
  };
}

export async function searchChallengeTeams(
  challengeId: string,
  query: string,
): Promise<TeamSearchResult[]> {
  return searchTeamsForChallenge(challengeId, query);
}

export async function inviteTeam(
  challengeId: string,
  teamId: string,
): Promise<FormState> {
  if (!challengeId || !teamId) {
    return { status: "error", message: "Elegí un equipo." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("invite_team_to_challenge", {
    p_challenge_id: challengeId,
    p_team_id: teamId,
  });

  if (error) return fail(error);

  revalidateChallenges(challengeId);
  return { status: "success", message: "Invitación enviada al equipo." };
}

export async function respondChallengeInvitation(
  invitationId: string,
  accept: boolean,
): Promise<FormState> {
  if (!invitationId) {
    return { status: "error", message: "Invitación inválida." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_challenge_invitation", {
    p_invitation_id: invitationId,
    p_accept: accept,
  });

  if (error) return fail(error);

  revalidateChallenges();
  return {
    status: "success",
    message: !accept
      ? "Invitación rechazada."
      : data?.status === "accepted"
        ? "Invitación aceptada. ¡Partido cerrado!"
        : "Invitación aceptada. Falta que el local elija la cancha.",
  };
}

export async function cancelChallengeInvitation(
  invitationId: string,
): Promise<Result<null>> {
  if (!invitationId) return err("Invitación inválida.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_challenge_invitation", {
    p_invitation_id: invitationId,
  });

  if (error) return err(businessMessage(error));

  revalidateChallenges();
  return ok(null);
}

export async function cancelChallenge(challengeId: string): Promise<Result<null>> {
  if (!challengeId) return err("Partido inválido.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_challenge", {
    p_challenge_id: challengeId,
  });
  if (error) return err(businessMessage(error));

  revalidateChallenges(challengeId);
  return ok(null);
}

const recordScoreSchema = z.object({
  matchId: z.string().uuid(),
  homeScore: z.coerce.number().int().min(0, "Mínimo 0").max(99, "Máximo 99"),
  awayScore: z.coerce.number().int().min(0, "Mínimo 0").max(99, "Máximo 99"),
});

export async function recordMatchScore(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = recordScoreSchema.safeParse({
    matchId: formData.get("matchId"),
    homeScore: formData.get("homeScore"),
    awayScore: formData.get("awayScore"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Marcador inválido.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_match_score", {
    p_match_id: parsed.data.matchId,
    p_home_score: parsed.data.homeScore,
    p_away_score: parsed.data.awayScore,
  });

  if (error) return fail(error);

  revalidatePath(`/partidos/${parsed.data.matchId}`);
  revalidatePath("/buscar-partido");
  revalidatePath("/equipos");
  return { status: "success", message: "Resultado guardado." };
}
