import { isSupabaseConfigured } from "@/core/config/env";
import type {
  TournamentMatchStatus,
  TournamentStatus,
  TournamentTeamStatus,
  TournamentType,
} from "@/features/tournaments/utils";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

type FootballFormat = Database["public"]["Enums"]["football_format"];

export type TournamentSummary = {
  id: string;
  venueId: string;
  venueName: string;
  venueSlug: string;
  cityName: string;
  name: string;
  description: string | null;
  format: FootballFormat;
  tournamentType: TournamentType;
  status: TournamentStatus;
  maxTeams: number;
  approvedTeamsCount: number;
  pendingTeamsCount: number;
  entryFee: number;
  prizeDescription: string | null;
  startsOn: string | null;
  endsOn: string | null;
  createdAt: string;
};

export type TournamentTeamEntry = {
  id: string;
  tournamentId: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string | null;
  captainId: string | null;
  status: TournamentTeamStatus;
  seed: number | null;
  createdAt: string;
};

export type TournamentMatchEntry = {
  id: string;
  tournamentId: string;
  round: number;
  matchOrder: number;
  homeTeamId: string | null;
  homeTeamName: string | null;
  awayTeamId: string | null;
  awayTeamName: string | null;
  homeScore: number | null;
  awayScore: number | null;
  winnerTeamId: string | null;
  nextMatchId: string | null;
  nextMatchSlot: "home" | "away" | null;
  courtId: string | null;
  courtName: string | null;
  scheduledAt: string | null;
  status: TournamentMatchStatus;
};

export type TournamentDetail = TournamentSummary & {
  teams: TournamentTeamEntry[];
  matches: TournamentMatchEntry[];
  venueCourts: Array<{ id: string; name: string }>;
};

async function hydrateSummaries(
  rows: Array<{
    id: string;
    venue_id: string;
    name: string;
    description: string | null;
    format: FootballFormat;
    tournament_type: string;
    status: string;
    max_teams: number;
    entry_fee: number;
    prize_description: string | null;
    starts_on: string | null;
    ends_on: string | null;
    created_at: string;
  }>,
): Promise<TournamentSummary[]> {
  if (rows.length === 0) return [];
  const supabase = await createClient();
  const venueIds = Array.from(new Set(rows.map((r) => r.venue_id)));
  const tournamentIds = rows.map((r) => r.id);

  const [{ data: venues }, { data: teams }] = await Promise.all([
    supabase
      .from("venues")
      .select("id, name, slug, city_id, cities(name)")
      .in("id", venueIds),
    supabase
      .from("tournament_teams")
      .select("tournament_id, status")
      .in("tournament_id", tournamentIds),
  ]);

  const venueMap = new Map<
    string,
    { name: string; slug: string; cityName: string }
  >();
  for (const v of venues ?? []) {
    const cityObj = Array.isArray(v.cities) ? v.cities[0] : v.cities;
    venueMap.set(v.id, {
      name: v.name,
      slug: v.slug,
      cityName: cityObj?.name ?? "",
    });
  }

  const approvedCount = new Map<string, number>();
  const pendingCount = new Map<string, number>();
  for (const t of teams ?? []) {
    if (t.status === "approved") {
      approvedCount.set(
        t.tournament_id,
        (approvedCount.get(t.tournament_id) ?? 0) + 1,
      );
    } else if (t.status === "pending") {
      pendingCount.set(
        t.tournament_id,
        (pendingCount.get(t.tournament_id) ?? 0) + 1,
      );
    }
  }

  return rows.map((row) => {
    const venue = venueMap.get(row.venue_id);
    return {
      id: row.id,
      venueId: row.venue_id,
      venueName: venue?.name ?? "Complejo",
      venueSlug: venue?.slug ?? "",
      cityName: venue?.cityName ?? "",
      name: row.name,
      description: row.description,
      format: row.format,
      tournamentType: row.tournament_type as TournamentType,
      status: row.status as TournamentStatus,
      maxTeams: row.max_teams,
      approvedTeamsCount: approvedCount.get(row.id) ?? 0,
      pendingTeamsCount: pendingCount.get(row.id) ?? 0,
      entryFee: row.entry_fee,
      prizeDescription: row.prize_description,
      startsOn: row.starts_on,
      endsOn: row.ends_on,
      createdAt: row.created_at,
    };
  });
}

export async function listPublicTournaments(): Promise<TournamentSummary[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tournaments")
    .select(
      "id, venue_id, name, description, format, tournament_type, status, max_teams, entry_fee, prize_description, starts_on, ends_on, created_at",
    )
    .neq("status", "draft")
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return hydrateSummaries(data);
}

export async function listVenueTournaments(
  venueIds: string[],
): Promise<TournamentSummary[]> {
  if (!isSupabaseConfigured || venueIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tournaments")
    .select(
      "id, venue_id, name, description, format, tournament_type, status, max_teams, entry_fee, prize_description, starts_on, ends_on, created_at",
    )
    .in("venue_id", venueIds)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return hydrateSummaries(data);
}

export async function getTournamentDetail(
  tournamentId: string,
): Promise<TournamentDetail | null> {
  if (!isSupabaseConfigured || !tournamentId) return null;
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("tournaments")
    .select(
      "id, venue_id, name, description, format, tournament_type, status, max_teams, entry_fee, prize_description, starts_on, ends_on, created_at",
    )
    .eq("id", tournamentId)
    .maybeSingle();

  if (error || !row) return null;

  const [summaries, { data: teamRows }, { data: matchRows }, { data: courtRows }] =
    await Promise.all([
      hydrateSummaries([row]),
      supabase
        .from("tournament_teams")
        .select(
          "id, tournament_id, team_id, status, seed, created_at, teams(name, logo_url, created_by)",
        )
        .eq("tournament_id", tournamentId)
        .order("created_at", { ascending: true }),
      supabase
        .from("tournament_matches")
        .select(
          "id, tournament_id, round, match_order, home_team_id, away_team_id, home_score, away_score, winner_team_id, next_match_id, next_match_slot, court_id, scheduled_at, status",
        )
        .eq("tournament_id", tournamentId)
        .order("round", { ascending: true })
        .order("match_order", { ascending: true }),
      supabase
        .from("courts")
        .select("id, name")
        .eq("venue_id", row.venue_id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

  const summary = summaries[0];
  if (!summary) return null;

  const teamNameMap = new Map<string, string>();
  const teams: TournamentTeamEntry[] = (teamRows ?? []).map((t) => {
    const teamObj = Array.isArray(t.teams) ? t.teams[0] : t.teams;
    const teamName = teamObj?.name ?? "Equipo";
    teamNameMap.set(t.team_id, teamName);
    return {
      id: t.id,
      tournamentId: t.tournament_id,
      teamId: t.team_id,
      teamName,
      teamLogoUrl: teamObj?.logo_url ?? null,
      captainId: teamObj?.created_by ?? null,
      status: t.status as TournamentTeamStatus,
      seed: t.seed,
      createdAt: t.created_at,
    };
  });

  const courtNameMap = new Map<string, string>();
  const venueCourts = (courtRows ?? []).map((c) => {
    courtNameMap.set(c.id, c.name);
    return { id: c.id, name: c.name };
  });

  const matches: TournamentMatchEntry[] = (matchRows ?? []).map((m) => ({
    id: m.id,
    tournamentId: m.tournament_id,
    round: m.round,
    matchOrder: m.match_order,
    homeTeamId: m.home_team_id,
    homeTeamName: m.home_team_id ? (teamNameMap.get(m.home_team_id) ?? "Equipo") : null,
    awayTeamId: m.away_team_id,
    awayTeamName: m.away_team_id ? (teamNameMap.get(m.away_team_id) ?? "Equipo") : null,
    homeScore: m.home_score,
    awayScore: m.away_score,
    winnerTeamId: m.winner_team_id,
    nextMatchId: m.next_match_id,
    nextMatchSlot: m.next_match_slot as "home" | "away" | null,
    courtId: m.court_id,
    courtName: m.court_id ? (courtNameMap.get(m.court_id) ?? null) : null,
    scheduledAt: m.scheduled_at,
    status: m.status as TournamentMatchStatus,
  }));

  return {
    ...summary,
    teams,
    matches,
    venueCourts,
  };
}
