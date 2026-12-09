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
      supabase
        .from("team_members")
        .select(
          "profile_id,member_role,status,jersey_number,formation_slot,profiles(full_name,avatar_url)",
        )
        .eq("team_id", id)
        .order("joined_at", { ascending: true }),
      supabase
        .from("team_invites")
        .select("id,token,expires_at,max_uses,revoked_at,created_at")
        .eq("team_id", id)
        .order("created_at", { ascending: false }),
    ]);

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
          (membersResult.data ?? []).some(
            (member) =>
              member.profile_id === user.id &&
              member.member_role === "captain" &&
              member.status === "active",
          ),
      ),
      members: (membersResult.data ?? []).map((member) => ({
        profileId: member.profile_id,
        fullName: member.profiles?.full_name ?? "Jugador",
        avatarUrl: member.profiles?.avatar_url ?? null,
        role: member.member_role,
        status: member.status,
        jerseyNumber: member.jersey_number,
        formationSlot: member.formation_slot,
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
