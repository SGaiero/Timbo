import { isSupabaseConfigured } from "@/core/config/env";
import type { Database } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type FootballFormat = Database["public"]["Enums"]["football_format"];
type TeamMemberRole = Database["public"]["Enums"]["team_member_role"];

export type MyTeam = {
  id: string;
  name: string;
  slug: string;
  format: FootballFormat;
  cityName: string;
  role: TeamMemberRole;
  description: string | null;
  logoUrl: string | null;
};

export type TeamMember = {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  role: TeamMemberRole;
  status: "active" | "left";
  jerseyNumber: number | null;
  formationSlot: number | null;
};

export type TeamInvite = {
  id: string;
  token: string;
  expiresAt: string | null;
  maxUses: number | null;
  revokedAt: string | null;
  createdAt: string;
};

export type IncomingTeamInvitation = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: FootballFormat;
  teamCityName: string;
  teamDescription: string | null;
  message: string | null;
  createdAt: string;
};

export type SentTeamInvitation = {
  id: string;
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  message: string | null;
  createdAt: string;
};

export type PlayerSearchResult = {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  cityName: string;
  hasPendingInvitation: boolean;
};

export type TeamDetail = {
  id: string;
  name: string;
  slug: string;
  format: FootballFormat;
  description: string | null;
  logoUrl: string | null;
  cityId: number;
  cityName: string;
  createdBy: string;
  isCaptain: boolean;
  formationPreset: string | null;
  members: TeamMember[];
  invites: TeamInvite[];
};

export async function listMyTeams(): Promise<MyTeam[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("team_members")
      .select(
        "member_role,teams(id,name,slug,format,description,logo_url,status,cities(name))",
      )
      .eq("profile_id", user.id)
      .eq("status", "active");

    if (error || !data) return [];

    return data
      .filter((row) => row.teams !== null)
      .map((row) => ({
        id: row.teams!.id,
        name: row.teams!.name,
        slug: row.teams!.slug,
        format: row.teams!.format,
        description: row.teams!.description,
        logoUrl: row.teams!.logo_url,
        cityName: row.teams!.cities?.name ?? "",
        role: row.member_role,
      }));
  } catch {
    return [];
  }
}

export async function getTeam(id: string): Promise<TeamDetail | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: team, error } = await supabase
      .from("teams")
      .select("id,name,slug,format,description,logo_url,city_id,created_by,formation_preset,cities(name)")
      .eq("id", id)
      .maybeSingle();

    if (error || !team) return null;

    const [membersResult, invitesResult] = await Promise.all([
      supabase.rpc("team_roster", { p_team_id: id }),
      supabase
        .from("team_invites")
        .select("id,token,expires_at,max_uses,revoked_at,created_at")
        .eq("team_id", id)
        .order("created_at", { ascending: false }),
    ]);

    const memberRows = membersResult.data ?? [];

    return {
      id: team.id,
      name: team.name,
      slug: team.slug,
      format: team.format,
      description: team.description,
      logoUrl: team.logo_url,
      cityId: team.city_id,
      cityName: team.cities?.name ?? "",
      createdBy: team.created_by,
      formationPreset: team.formation_preset,
      isCaptain: Boolean(
        user &&
          memberRows.some(
            (member) =>
              member.profile_id === user.id &&
              member.member_role === "captain" &&
              member.status === "active",
          ),
      ),
      members: memberRows.map((member) => ({
        profileId: member.profile_id,
        fullName: member.full_name ?? "Jugador",
        avatarUrl: member.avatar_url ?? null,
        role: member.member_role,
        status: member.status,
        jerseyNumber: member.jersey_number ?? null,
        formationSlot: member.formation_slot ?? null,
      })),
      invites: (invitesResult.data ?? []).map((invite) => ({
        id: invite.id,
        token: invite.token,
        expiresAt: invite.expires_at,
        maxUses: invite.max_uses,
        revokedAt: invite.revoked_at,
        createdAt: invite.created_at,
      })),
    };
  } catch {
    return null;
  }
}

export async function listMyTeamInvitations(): Promise<IncomingTeamInvitation[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("team_invitations")
      .select("id,team_id,message,created_at,teams(name,format,description,cities(name))")
      .eq("profile_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((invitation) => ({
      id: invitation.id,
      teamId: invitation.team_id,
      teamName: invitation.teams?.name ?? "Equipo",
      teamFormat: invitation.teams?.format ?? "f5",
      teamCityName: invitation.teams?.cities?.name ?? "",
      teamDescription: invitation.teams?.description ?? null,
      message: invitation.message,
      createdAt: invitation.created_at,
    }));
  } catch {
    return [];
  }
}

export async function listSentTeamInvitations(
  teamId: string,
): Promise<SentTeamInvitation[]> {
  if (!isSupabaseConfigured || !teamId) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("list_sent_team_invitations", {
      p_team_id: teamId,
    });

    if (error || !data) return [];

    return data.map((invitation) => ({
      id: invitation.id,
      profileId: invitation.profile_id,
      fullName: invitation.full_name,
      avatarUrl: invitation.avatar_url ?? null,
      message: invitation.message ?? null,
      createdAt: invitation.created_at,
    }));
  } catch {
    return [];
  }
}

export async function searchPlayersForTeam(
  teamId: string,
  query: string,
): Promise<PlayerSearchResult[]> {
  if (!isSupabaseConfigured || !teamId || query.trim().length < 2) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("search_invitable_players", {
      p_team_id: teamId,
      p_query: query.trim(),
    });

    if (error || !data) return [];

    return data.map((player) => ({
      profileId: player.profile_id,
      fullName: player.full_name,
      avatarUrl: player.avatar_url ?? null,
      cityName: player.city_name ?? "",
      hasPendingInvitation: player.has_pending_invitation ?? false,
    }));
  } catch {
    return [];
  }
}
