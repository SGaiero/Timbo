import { isSupabaseConfigured } from "@/core/config/env";
import { argentinaLocalToIso } from "@/core/utils/datetime";
import { expireAndRefundUnmatchedSplitBookings } from "@/features/billing/booking-mercadopago";
import type { Database } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type ChallengeStatus = Database["public"]["Enums"]["challenge_status"];
type ChallengeVisibility = Database["public"]["Enums"]["challenge_visibility"];
type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type MatchStatus = Database["public"]["Enums"]["match_status"];
type FootballFormat = Database["public"]["Enums"]["football_format"];
type InvitationStatus = Database["public"]["Enums"]["invitation_status"];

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
  bookingVenueName: string | null;
  bookingCourtName: string | null;
  bookingPaymentStatus: string | null;
  bookingPriceTotal: number | null;
  bookingMpConnected: boolean;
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

export type ChallengeInvitation = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: FootballFormat;
  teamCityName: string;
  message: string | null;
  status: InvitationStatus;
  createdAt: string;
};

export type IncomingChallengeInvitation = {
  id: string;
  challengeId: string;
  homeTeamId: string;
  homeTeamName: string;
  homeTeamFormat: FootballFormat;
  cityName: string;
  windowStart: string;
  windowEnd: string;
  visibility: ChallengeVisibility;
  message: string | null;
  createdAt: string;
};

export type TeamSearchResult = {
  teamId: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  format: FootballFormat;
  cityName: string;
  memberCount: number;
  captainName: string | null;
  hasPendingInvitation: boolean;
  hasApplication: boolean;
};

export type ChallengeBooking = {
  id: string;
  status: string;
  paymentStatus: string;
  holdExpiresAt: string | null;
  startsAt: string;
  endsAt: string;
  priceTotal: number;
  courtName: string;
  venueId: string;
  venueName: string;
  venueSlug: string;
  venueMpConnected: boolean;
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

export type AppliedChallengeItem = {
  applicationId: string;
  applicationStatus: ApplicationStatus;
  applicantTeamId: string;
  applicantTeamName: string;
  challengeId: string;
  challengeStatus: ChallengeStatus;
  homeTeamName: string;
  homeTeamFormat: FootballFormat;
  cityName: string;
  windowStart: string;
  windowEnd: string;
  bookingVenueName: string | null;
  bookingCourtName: string | null;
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

export async function listOpenChallenges(filters?: {
  cityId?: number;
  date?: string;
  format?: Database["public"]["Enums"]["football_format"];
}): Promise<ChallengeListItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    await expireAndRefundUnmatchedSplitBookings().catch(() => {});
    const supabase = await createClient();
    let query = supabase
      .from("challenges")
      .select(
        "id,team_id,city_id,window_start,window_end,status,visibility,booking_id,split_cost,notes,teams!inner(name,format),cities(name),bookings(status,payment_status,price_total,starts_at,ends_at,courts(name,venues(name,mp_connected)))",
      )
      .in("status", ["open", "negotiating"])
      .eq("visibility", "public")
      .gte("window_end", new Date().toISOString());

    if (filters?.cityId) query = query.eq("city_id", filters.cityId);
    if (filters?.format) query = query.eq("teams.format", filters.format);
    if (filters?.date) {
      const dayStart = argentinaLocalToIso(`${filters.date}T00:00`);
      const next = new Date(`${filters.date}T12:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      const nextDate = next.toISOString().slice(0, 10);
      const dayEnd = argentinaLocalToIso(`${nextDate}T00:00`);
      if (dayStart && dayEnd) {
        query = query.lt("window_start", dayEnd).gt("window_end", dayStart);
      }
    }

    const { data, error } = await query
      .order("window_start", { ascending: true })
      .limit(50);

    if (error || !data) return [];

    return data
      .filter((challenge) => {
        if (
          challenge.split_cost &&
          challenge.bookings &&
          challenge.bookings.courts?.venues?.mp_connected &&
          challenge.bookings.payment_status === "pending"
        ) {
          return false;
        }
        return true;
      })
      .map((challenge) => ({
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
        bookingVenueName: challenge.bookings?.courts?.venues?.name ?? null,
        bookingCourtName: challenge.bookings?.courts?.name ?? null,
        bookingPaymentStatus: challenge.bookings?.payment_status ?? null,
        bookingPriceTotal: challenge.bookings?.price_total ?? null,
        bookingMpConnected: Boolean(
          challenge.bookings?.courts?.venues?.mp_connected,
        ),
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
        "id,team_id,city_id,window_start,window_end,status,visibility,booking_id,split_cost,notes,teams(name,format),cities(name),bookings(status,payment_status,price_total,starts_at,ends_at,courts(name,venues(name,mp_connected)))",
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
      bookingVenueName: challenge.bookings?.courts?.venues?.name ?? null,
      bookingCourtName: challenge.bookings?.courts?.name ?? null,
      bookingPaymentStatus: challenge.bookings?.payment_status ?? null,
      bookingPriceTotal: challenge.bookings?.price_total ?? null,
      bookingMpConnected: Boolean(
        challenge.bookings?.courts?.venues?.mp_connected,
      ),
    }));
  } catch {
    return [];
  }
}

export async function listMyAppliedChallenges(
  teamIds: string[],
): Promise<AppliedChallengeItem[]> {
  if (!isSupabaseConfigured || teamIds.length === 0) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenge_applications")
      .select(
        "id,status,team_id,created_at,teams(name),challenges!inner(id,status,window_start,window_end,teams(name,format),cities(name),bookings(courts(name,venues(name))))",
      )
      .in("team_id", teamIds)
      .neq("status", "withdrawn")
      .in("challenges.status", ["open", "negotiating", "matched"])
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !data) return [];

    return data.map((application) => ({
      applicationId: application.id,
      applicationStatus: application.status,
      applicantTeamId: application.team_id,
      applicantTeamName: application.teams?.name ?? "Tu equipo",
      challengeId: application.challenges.id,
      challengeStatus: application.challenges.status,
      homeTeamName: application.challenges.teams?.name ?? "Equipo",
      homeTeamFormat: application.challenges.teams?.format ?? "f5",
      cityName: application.challenges.cities?.name ?? "",
      windowStart: application.challenges.window_start,
      windowEnd: application.challenges.window_end,
      bookingVenueName: application.challenges.bookings?.courts?.venues?.name ?? null,
      bookingCourtName: application.challenges.bookings?.courts?.name ?? null,
    }));
  } catch {
    return [];
  }
}

export async function getChallengeByBookingId(
  bookingId: string,
): Promise<{ id: string; status: ChallengeStatus; visibility: ChallengeVisibility } | null> {
  if (!isSupabaseConfigured || !bookingId) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenges")
      .select("id,status,visibility")
      .eq("booking_id", bookingId)
      .maybeSingle();

    if (error || !data) return null;
    return { id: data.id, status: data.status, visibility: data.visibility };
  } catch {
    return null;
  }
}

export async function getMatchIdByChallengeId(
  challengeId: string,
): Promise<string | null> {
  if (!isSupabaseConfigured || !challengeId) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("matches")
      .select("id")
      .eq("challenge_id", challengeId)
      .maybeSingle();
    return data?.id ?? null;
  } catch {
    return null;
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
              "id,status,payment_status,hold_expires_at,starts_at,ends_at,price_total,courts(name,venues(id,name,slug,mp_connected))",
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
            paymentStatus: booking.payment_status,
            holdExpiresAt: booking.hold_expires_at,
            startsAt: booking.starts_at,
            endsAt: booking.ends_at,
            priceTotal: booking.price_total,
            courtName: booking.courts?.name ?? "Cancha",
            venueId: booking.courts?.venues?.id ?? "",
            venueName: booking.courts?.venues?.name ?? "Complejo",
            venueSlug: booking.courts?.venues?.slug ?? "",
            venueMpConnected: Boolean(booking.courts?.venues?.mp_connected),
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

export async function listChallengeInvitations(
  challengeId: string,
): Promise<ChallengeInvitation[]> {
  if (!isSupabaseConfigured || !challengeId) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenge_invitations")
      .select("id,team_id,message,status,created_at,teams(name,format,cities(name))")
      .eq("challenge_id", challengeId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((invitation) => ({
      id: invitation.id,
      teamId: invitation.team_id,
      teamName: invitation.teams?.name ?? "Equipo",
      teamFormat: invitation.teams?.format ?? "f5",
      teamCityName: invitation.teams?.cities?.name ?? "",
      message: invitation.message,
      status: invitation.status,
      createdAt: invitation.created_at,
    }));
  } catch {
    return [];
  }
}

export async function getMyPendingChallengeInvitation(
  challengeId: string,
  captainTeamIds: string[],
): Promise<{ id: string; teamId: string; teamName: string; message: string | null } | null> {
  if (!isSupabaseConfigured || !challengeId || captainTeamIds.length === 0) {
    return null;
  }
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenge_invitations")
      .select("id,team_id,message,teams(name)")
      .eq("challenge_id", challengeId)
      .in("team_id", captainTeamIds)
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      teamId: data.team_id,
      teamName: data.teams?.name ?? "Tu equipo",
      message: data.message,
    };
  } catch {
    return null;
  }
}

export async function listMyChallengeInvitations(
  captainTeamIds: string[],
): Promise<IncomingChallengeInvitation[]> {
  if (!isSupabaseConfigured || captainTeamIds.length === 0) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("challenge_invitations")
      .select(
        "id,challenge_id,message,created_at,challenges(team_id,window_start,window_end,visibility,status,cities(name),teams(name,format))",
      )
      .in("team_id", captainTeamIds)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    const now = Date.now();

    return data
      .filter(
        (invitation) =>
          invitation.challenges &&
          ["open", "negotiating"].includes(invitation.challenges.status) &&
          new Date(invitation.challenges.window_end).getTime() >= now,
      )
      .map((invitation) => ({
        id: invitation.id,
        challengeId: invitation.challenge_id,
        homeTeamId: invitation.challenges!.team_id,
        homeTeamName: invitation.challenges!.teams?.name ?? "Equipo",
        homeTeamFormat: invitation.challenges!.teams?.format ?? "f5",
        cityName: invitation.challenges!.cities?.name ?? "",
        windowStart: invitation.challenges!.window_start,
        windowEnd: invitation.challenges!.window_end,
        visibility: invitation.challenges!.visibility,
        message: invitation.message,
        createdAt: invitation.created_at,
      }));
  } catch {
    return [];
  }
}

export async function searchTeamsForChallenge(
  challengeId: string,
  query: string,
): Promise<TeamSearchResult[]> {
  if (!isSupabaseConfigured || !challengeId || query.trim().length < 2) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("search_invitable_teams", {
      p_challenge_id: challengeId,
      p_query: query.trim(),
    });

    if (error || !data) return [];

    return data.map((team) => ({
      teamId: team.team_id,
      name: team.name,
      description: team.description ?? null,
      logoUrl: team.logo_url ?? null,
      format: team.format,
      cityName: team.city_name ?? "",
      memberCount: team.member_count ?? 0,
      captainName: team.captain_name ?? null,
      hasPendingInvitation: team.has_pending_invitation ?? false,
      hasApplication: team.has_application ?? false,
    }));
  } catch {
    return [];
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

export type MatchTeamInfo = {
  id: string;
  name: string;
  format: FootballFormat;
  logoUrl: string | null;
  cityName: string;
  captainName: string | null;
  memberCount: number;
  played: number;
  wins: number;
};

export type MatchSplitPayment = {
  teamId: string | null;
  teamSide: "home" | "away";
  amount: number;
  status: string;
};

export type MatchDetail = {
  id: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  challengeId: string | null;
  splitCost: boolean;
  notes: string | null;
  homeTeam: MatchTeamInfo;
  awayTeam: MatchTeamInfo;
  splitPayments: MatchSplitPayment[];
  booking: {
    id: string;
    teamId: string | null;
    status: string;
    paymentStatus: string;
    startsAt: string;
    endsAt: string;
    priceTotal: number;
    courtName: string;
    venueId: string;
    venueName: string;
    venueSlug: string;
    venueAddress: string;
    venueCity: string;
    venuePhone: string | null;
    venueMpConnected: boolean;
  } | null;
};

export async function getMatchById(id: string): Promise<MatchDetail | null> {
  if (!isSupabaseConfigured) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }

  try {
    const supabase = await createClient();
    const { data: match, error } = await supabase
      .from("matches")
      .select(
        "id,status,home_team_id,away_team_id,home_score,away_score,booking_id,challenge_id",
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !match) return null;

    const teamIds = [match.home_team_id, match.away_team_id];

    const [
      teamsResult,
      summariesResult,
      bookingResult,
      challengeResult,
      splitPaymentsResult,
    ] = await Promise.all([
      supabase
        .from("teams")
        .select("id,name,format,logo_url,cities(name)")
        .in("id", teamIds),
      supabase.rpc("team_summaries", { p_team_ids: teamIds }),
      supabase
        .from("bookings")
        .select(
          "id,team_id,status,payment_status,starts_at,ends_at,price_total,courts(name,venues(id,name,slug,address,phone,mp_connected,cities(name)))",
        )
        .eq("id", match.booking_id)
        .maybeSingle(),
      match.challenge_id
        ? supabase
            .from("challenges")
            .select("split_cost,notes")
            .eq("id", match.challenge_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from("booking_payments")
        .select("team_id,team_side,amount,status")
        .eq("booking_id", match.booking_id)
        .not("team_side", "is", null)
        .eq("status", "approved")
        .is("refunded_at", null),
    ]);

    const teamMap = new Map(
      (teamsResult.data ?? []).map((team) => [team.id, team]),
    );
    const summaryMap = new Map(
      (summariesResult.data ?? []).map((row) => [row.team_id, row]),
    );

    function buildTeamInfo(teamId: string): MatchTeamInfo {
      const team = teamMap.get(teamId);
      const summary = summaryMap.get(teamId);
      return {
        id: teamId,
        name: team?.name ?? "Equipo",
        format: team?.format ?? "f5",
        logoUrl: team?.logo_url ?? null,
        cityName: team?.cities?.name ?? "",
        captainName: summary?.captain_name ?? null,
        memberCount: summary?.member_count ?? 0,
        played: summary?.played ?? 0,
        wins: summary?.wins ?? 0,
      };
    }

    const booking = bookingResult.data;
    const splitPayments: MatchSplitPayment[] = (splitPaymentsResult.data ?? [])
      .filter(
        (p): p is typeof p & { team_side: "home" | "away" } =>
          p.team_side === "home" || p.team_side === "away",
      )
      .map((p) => ({
        teamId: p.team_id,
        teamSide: p.team_side,
        amount: p.amount,
        status: p.status,
      }));

    return {
      id: match.id,
      status: match.status,
      homeScore: match.home_score,
      awayScore: match.away_score,
      challengeId: match.challenge_id,
      splitCost: challengeResult.data?.split_cost ?? true,
      notes: challengeResult.data?.notes ?? null,
      homeTeam: buildTeamInfo(match.home_team_id),
      awayTeam: buildTeamInfo(match.away_team_id),
      splitPayments,
      booking: booking
        ? {
            id: booking.id,
            teamId: booking.team_id,
            status: booking.status,
            paymentStatus: booking.payment_status,
            startsAt: booking.starts_at,
            endsAt: booking.ends_at,
            priceTotal: booking.price_total,
            courtName: booking.courts?.name ?? "Cancha",
            venueId: booking.courts?.venues?.id ?? "",
            venueName: booking.courts?.venues?.name ?? "Complejo",
            venueSlug: booking.courts?.venues?.slug ?? "",
            venueAddress: booking.courts?.venues?.address ?? "",
            venueCity: booking.courts?.venues?.cities?.name ?? "",
            venuePhone: booking.courts?.venues?.phone ?? null,
            venueMpConnected: booking.courts?.venues?.mp_connected ?? false,
          }
        : null,
    };
  } catch {
    return null;
  }
}
