import { isSupabaseConfigured } from "@/core/config/env";
import type { Database } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type ChallengeStatus = Database["public"]["Enums"]["challenge_status"];
type ChallengeVisibility = Database["public"]["Enums"]["challenge_visibility"];
type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type MatchStatus = Database["public"]["Enums"]["match_status"];
type FootballFormat = Database["public"]["Enums"]["football_format"];

export type ChallengeListItem = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: FootballFormat;
  cityId: number;
  cityName: string;
  windowStart: string;
  windowEnd: string;
  status: ChallengeStatus;
  visibility: ChallengeVisibility;
  bookingId: string | null;
  splitCost: boolean;
  notes: string | null;
};

export type ChallengeApplication = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: FootballFormat;
  teamDescription: string | null;
  teamLogoUrl: string | null;
  teamCityName: string;
  captainName: string | null;
  memberCount: number;
  played: number;
  wins: number;
  message: string | null;
  status: ApplicationStatus;
  createdAt: string;
};

export type ChallengeBooking = {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string;
  priceTotal: number;
  courtName: string;
  venueName: string;
  venueSlug: string;
};

export type ChallengeDetail = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: FootballFormat;
  cityId: number;
  cityName: string;
  windowStart: string;
  windowEnd: string;
  status: ChallengeStatus;
  visibility: ChallengeVisibility;
  splitCost: boolean;
  notes: string | null;
  createdBy: string;
  /** Hay reserva vinculada, aunque el usuario actual no pueda ver sus datos. */
  hasBooking: boolean;
  booking: ChallengeBooking | null;
  applications: ChallengeApplication[];
};

export type MatchItem = {
  id: string;
  status: MatchStatus;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number | null;
  awayScore: number | null;
  startsAt: string | null;
  endsAt: string | null;
  courtName: string | null;
  venueName: string | null;
};

export async function listOpenChallenges(): Promise<ChallengeListItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenges")
      .select(
        "id,team_id,city_id,window_start,window_end,status,visibility,booking_id,split_cost,notes,teams(name,format),cities(name)",
      )
      .in("status", ["open", "negotiating"])
      .eq("visibility", "public")
      .gte("window_end", new Date().toISOString())
      .order("window_start", { ascending: true })
      .limit(50);

    if (error || !data) return [];

    return data.map((challenge) => ({
      id: challenge.id,
      teamId: challenge.team_id,
      teamName: challenge.teams?.name ?? "Equipo",
      teamFormat: challenge.teams?.format ?? "f5",
      cityId: challenge.city_id,
      cityName: challenge.cities?.name ?? "",
      windowStart: challenge.window_start,
      windowEnd: challenge.window_end,
      status: challenge.status,
      visibility: challenge.visibility,
      bookingId: challenge.booking_id,
      splitCost: challenge.split_cost,
      notes: challenge.notes,
    }));
  } catch {
    return [];
  }
}

export async function listMyChallenges(teamIds: string[]): Promise<ChallengeListItem[]> {
  if (!isSupabaseConfigured || teamIds.length === 0) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenges")
      .select(
        "id,team_id,city_id,window_start,window_end,status,visibility,booking_id,split_cost,notes,teams(name,format),cities(name)",
      )
      .in("team_id", teamIds)
      .order("window_start", { ascending: false })
      .limit(30);

    if (error || !data) return [];

    return data.map((challenge) => ({
      id: challenge.id,
      teamId: challenge.team_id,
      teamName: challenge.teams?.name ?? "Equipo",
      teamFormat: challenge.teams?.format ?? "f5",
      cityId: challenge.city_id,
      cityName: challenge.cities?.name ?? "",
      windowStart: challenge.window_start,
      windowEnd: challenge.window_end,
      status: challenge.status,
      visibility: challenge.visibility,
      bookingId: challenge.booking_id,
      splitCost: challenge.split_cost,
      notes: challenge.notes,
    }));
  } catch {
    return [];
  }
}

export async function getChallenge(id: string): Promise<ChallengeDetail | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const { data: challenge, error } = await supabase
      .from("challenges")
      .select(
        "id,team_id,city_id,window_start,window_end,status,visibility,split_cost,notes,created_by,booking_id,teams(name,format),cities(name)",
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !challenge) return null;

    const [applicationsResult, bookingResult] = await Promise.all([
      supabase
        .from("challenge_applications")
        .select(
          "id,team_id,message,status,created_at,teams(name,format,description,logo_url,slug,cities(name))",
        )
        .eq("challenge_id", id)
        .order("created_at", { ascending: true }),
      challenge.booking_id
        ? supabase
            .from("bookings")
            .select(
              "id,status,starts_at,ends_at,price_total,courts(name,venues(name,slug))",
            )
            .eq("id", challenge.booking_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const applicationRows = applicationsResult.data ?? [];
    const applicantTeamIds = [...new Set(applicationRows.map((app) => app.team_id))];

    const summaries = new Map<
      string,
      { captain_name: string | null; member_count: number; played: number; wins: number }
    >();
    if (applicantTeamIds.length > 0) {
      const { data: summaryRows } = await supabase.rpc("team_summaries", {
        p_team_ids: applicantTeamIds,
      });
      for (const row of summaryRows ?? []) {
        summaries.set(row.team_id, row);
      }
    }

    const booking = bookingResult.data;

    return {
      id: challenge.id,
      teamId: challenge.team_id,
      teamName: challenge.teams?.name ?? "Equipo",
      teamFormat: challenge.teams?.format ?? "f5",
      cityId: challenge.city_id,
      cityName: challenge.cities?.name ?? "",
      windowStart: challenge.window_start,
      windowEnd: challenge.window_end,
      status: challenge.status,
      visibility: challenge.visibility,
      splitCost: challenge.split_cost,
      notes: challenge.notes,
      createdBy: challenge.created_by,
      hasBooking: Boolean(challenge.booking_id),
      booking: booking
        ? {
            id: booking.id,
            status: booking.status,
            startsAt: booking.starts_at,
            endsAt: booking.ends_at,
            priceTotal: booking.price_total,
            courtName: booking.courts?.name ?? "Cancha",
            venueName: booking.courts?.venues?.name ?? "Complejo",
            venueSlug: booking.courts?.venues?.slug ?? "",
          }
        : null,
      applications: applicationRows.map((application) => {
        const summary = summaries.get(application.team_id);
        return {
          id: application.id,
          teamId: application.team_id,
          teamName: application.teams?.name ?? "Equipo",
          teamFormat: application.teams?.format ?? "f5",
          teamDescription: application.teams?.description ?? null,
          teamLogoUrl: application.teams?.logo_url ?? null,
          teamCityName: application.teams?.cities?.name ?? "",
          captainName: summary?.captain_name ?? null,
          memberCount: summary?.member_count ?? 0,
          played: summary?.played ?? 0,
          wins: summary?.wins ?? 0,
          message: application.message,
          status: application.status,
          createdAt: application.created_at,
        };
      }),
    };
  } catch {
    return null;
  }
}

export async function listMyMatches(): Promise<MatchItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data: matches, error } = await supabase
      .from("matches")
      .select(
        "id,status,home_team_id,away_team_id,home_score,away_score,booking_id",
      )
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !matches || matches.length === 0) return [];

    const teamIds = [
      ...new Set(matches.flatMap((match) => [match.home_team_id, match.away_team_id])),
    ];
    const bookingIds = [...new Set(matches.map((match) => match.booking_id))];

    const [teamsResult, bookingsResult] = await Promise.all([
      supabase.from("teams").select("id,name").in("id", teamIds),
      supabase
        .from("bookings")
        .select("id,starts_at,ends_at,courts(name,venues(name))")
        .in("id", bookingIds),
    ]);

    const teamNames = new Map(
      (teamsResult.data ?? []).map((team) => [team.id, team.name]),
    );
    const bookings = new Map(
      (bookingsResult.data ?? []).map((booking) => [booking.id, booking]),
    );

    return matches.map((match) => {
      const booking = bookings.get(match.booking_id);
      return {
        id: match.id,
        status: match.status,
        homeTeamName: teamNames.get(match.home_team_id) ?? "Equipo",
        awayTeamName: teamNames.get(match.away_team_id) ?? "Equipo",
        homeScore: match.home_score,
        awayScore: match.away_score,
        startsAt: booking?.starts_at ?? null,
        endsAt: booking?.ends_at ?? null,
        courtName: booking?.courts?.name ?? null,
        venueName: booking?.courts?.venues?.name ?? null,
      };
    });
  } catch {
    return [];
  }
}
