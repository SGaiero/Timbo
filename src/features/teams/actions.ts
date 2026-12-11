"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { businessMessage } from "@/core/errors/business-errors";
import type { FormState } from "@/core/forms/form-state";
import { err, ok, type Result } from "@/core/result/result";
import {
  searchPlayersForTeam,
  type PlayerSearchResult,
} from "@/features/teams/data/queries";
import { FORMATIONS } from "@/features/teams/formations";
import { createClient } from "@/lib/supabase/server";

const formatEnum = z.enum(["f5", "f7", "f8", "f11"]);

function fail(error: unknown): FormState {
  return { status: "error", message: businessMessage(error as never) };
}

const createTeamSchema = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre del equipo").max(60),
  format: formatEnum,
  cityId: z.coerce.number().int().positive("Elegí una ciudad"),
  description: z.string().trim().max(400).optional(),
});

export async function createTeam(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createTeamSchema.safeParse({
    name: formData.get("name"),
    format: formData.get("format"),
    cityId: formData.get("cityId"),
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_team", {
    p_name: parsed.data.name,
    p_format: parsed.data.format,
    p_city_id: parsed.data.cityId,
    ...(parsed.data.description ? { p_description: parsed.data.description } : {}),
  });

  if (error) return fail(error);

  revalidatePath("/equipos");
  revalidatePath("/inicio");
  if (data) redirect(`/equipos/${data.id}`);
  return {
    status: "success",
    message: "Equipo creado. Ya sos capitán: generá un link de invitación.",
  };
}

const inviteSchema = z.object({
  teamId: z.string().uuid(),
  maxUses: z
    .union([z.literal(""), z.coerce.number().int().min(1).max(99)])
    .optional(),
  days: z.union([z.literal(""), z.coerce.number().int().min(1).max(365)]).optional(),
});

export async function createInvite(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = inviteSchema.safeParse({
    teamId: formData.get("teamId"),
    maxUses: formData.get("maxUses") ?? "",
    days: formData.get("days") ?? "",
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

  const expiresAt =
    typeof parsed.data.days === "number"
      ? new Date(Date.now() + parsed.data.days * 86_400_000).toISOString()
      : null;

  const { error } = await supabase.from("team_invites").insert({
    team_id: parsed.data.teamId,
    created_by: user.id,
    max_uses: typeof parsed.data.maxUses === "number" ? parsed.data.maxUses : null,
    expires_at: expiresAt,
  });

  if (error) return fail(error);

  revalidatePath(`/equipos/${parsed.data.teamId}`);
  return { status: "success", message: "Link de invitación generado." };
}

export async function joinTeam(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = String(formData.get("token") ?? "").trim();
  if (!token) return { status: "error", message: "Falta el código de invitación." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_team", { p_token: token });

  if (error) return fail(error);

  revalidatePath("/equipos");
  revalidatePath("/inicio");
  if (data) redirect(`/equipos/${data.id}`);
  return { status: "success", message: "Te uniste al equipo." };
}

export async function revokeInvite(
  inviteId: string,
  teamId: string,
): Promise<Result<null>> {
  if (!inviteId || !teamId) return err("Invitación inválida.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("team_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("team_id", teamId);

  if (error) return err(businessMessage(error));

  revalidatePath(`/equipos/${teamId}`);
  return ok(null);
}

export async function searchPlayers(
  teamId: string,
  query: string,
): Promise<PlayerSearchResult[]> {
  return searchPlayersForTeam(teamId, query);
}

export async function invitePlayer(
  teamId: string,
  profileId: string,
): Promise<FormState> {
  if (!z.string().uuid().safeParse(teamId).success) {
    return { status: "error", message: "Equipo inválido." };
  }
  if (!z.string().uuid().safeParse(profileId).success) {
    return { status: "error", message: "Jugador inválido." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("invite_player_to_team", {
    p_team_id: teamId,
    p_profile_id: profileId,
  });

  if (error) return fail(error);

  revalidatePath(`/equipos/${teamId}`);
  revalidatePath("/equipos");
  return { status: "success", message: "Invitación enviada." };
}

export async function respondTeamInvitation(
  invitationId: string,
  accept: boolean,
): Promise<FormState> {
  if (!z.string().uuid().safeParse(invitationId).success) {
    return { status: "error", message: "Invitación inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_team_invitation", {
    p_invitation_id: invitationId,
    p_accept: accept,
  });

  if (error) return fail(error);

  revalidatePath("/equipos");
  revalidatePath("/inicio");
  return {
    status: "success",
    message: accept ? "Te sumaste al equipo." : "Invitación rechazada.",
  };
}

export async function cancelTeamInvitation(
  invitationId: string,
  teamId: string,
): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(invitationId).success) {
    return err("Invitación inválida.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_team_invitation", {
    p_invitation_id: invitationId,
  });

  if (error) return err(businessMessage(error));

  revalidatePath(`/equipos/${teamId}`);
  return ok(null);
}

export async function leaveTeam(teamId: string): Promise<Result<null>> {
  if (!teamId) return err("Equipo inválido.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_team", { p_team_id: teamId });
  if (error) return err(businessMessage(error));

  revalidatePath("/equipos");
  revalidatePath("/inicio");
  return ok(null);
}

const updateTeamSchema = z.object({
  teamId: z.string().uuid(),
  name: z.string().trim().min(2, "Ingresá el nombre").max(60),
  description: z.string().trim().max(400).optional(),
});

export async function updateJerseys(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const teamId = String(formData.get("teamId") ?? "");
  if (!z.string().uuid().safeParse(teamId).success) {
    return { status: "error", message: "Equipo inválido." };
  }

  const updates: { profileId: string; jersey: number | null }[] = [];

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("jersey_")) continue;
    const profileId = key.slice("jersey_".length);
    if (!z.string().uuid().safeParse(profileId).success) continue;

    const raw = String(value).trim();
    if (raw === "") {
      updates.push({ profileId, jersey: null });
      continue;
    }

    const number = Number(raw);
    if (!Number.isInteger(number) || number < 1 || number > 99) {
      return { status: "error", message: "Los dorsales van de 1 a 99." };
    }
    updates.push({ profileId, jersey: number });
  }

  if (updates.length === 0) {
    return { status: "error", message: "No hay dorsales para guardar." };
  }

  const supabase = await createClient();

  for (const update of updates) {
    const { error } = await supabase
      .from("team_members")
      .update({ jersey_number: update.jersey })
      .eq("team_id", teamId)
      .eq("profile_id", update.profileId);

    if (error) return fail(error);
  }

  revalidatePath(`/equipos/${teamId}`);
  return { status: "success", message: "Dorsales actualizados." };
}

export async function updateFormation(
  teamId: string,
  presetId: string,
  assignments: { profileId: string; slot: number }[],
): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(teamId).success) {
    return err("Equipo inválido.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("format")
    .eq("id", teamId)
    .maybeSingle();

  if (teamError || !team) return err("Equipo inexistente.");

  const preset = FORMATIONS[team.format].find((item) => item.id === presetId);
  if (!preset) return err("Formación inválida para este equipo.");

  const { data: membership, error: membershipError } = await supabase
    .from("team_members")
    .select("member_role,status")
    .eq("team_id", teamId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (membershipError) return err(businessMessage(membershipError));
  if (
    !membership ||
    membership.member_role !== "captain" ||
    membership.status !== "active"
  ) {
    return err("Solo el capitán puede modificar la formación.");
  }

  const { data: activeMembers, error: membersError } = await supabase
    .from("team_members")
    .select("profile_id")
    .eq("team_id", teamId)
    .eq("status", "active");

  if (membersError) return err(businessMessage(membersError));

  const allowedProfiles = new Set((activeMembers ?? []).map((member) => member.profile_id));
  const usedSlots = new Set<number>();
  const usedProfiles = new Set<string>();

  for (const assignment of assignments) {
    if (
      !Number.isInteger(assignment.slot) ||
      assignment.slot < 0 ||
      assignment.slot >= preset.slots.length
    ) {
      return err("Posición inválida para esta formación.");
    }
    if (usedSlots.has(assignment.slot)) {
      return err("Hay dos jugadores en la misma posición.");
    }
    if (!allowedProfiles.has(assignment.profileId)) {
      return err("Ese jugador no pertenece al equipo.");
    }
    if (usedProfiles.has(assignment.profileId)) {
      return err("Un jugador no puede ocupar dos posiciones.");
    }
    usedSlots.add(assignment.slot);
    usedProfiles.add(assignment.profileId);
  }

  const { error: presetError } = await supabase
    .from("teams")
    .update({ formation_preset: preset.id })
    .eq("id", teamId);

  if (presetError) return err(businessMessage(presetError));

  const { error: clearError } = await supabase
    .from("team_members")
    .update({ formation_slot: null })
    .eq("team_id", teamId);

  if (clearError) return err(businessMessage(clearError));

  for (const assignment of assignments) {
    const { error } = await supabase
      .from("team_members")
      .update({ formation_slot: assignment.slot })
      .eq("team_id", teamId)
      .eq("profile_id", assignment.profileId);

    if (error) return err(businessMessage(error));
  }

  revalidatePath(`/equipos/${teamId}`);
  revalidatePath("/equipos");
  return ok(null);
}

export async function updateTeam(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateTeamSchema.safeParse({
    teamId: formData.get("teamId"),
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("teams")
    .update({
      name: parsed.data.name,
      description: parsed.data.description ? parsed.data.description : null,
    })
    .eq("id", parsed.data.teamId);

  if (error) return fail(error);

  revalidatePath(`/equipos/${parsed.data.teamId}`);
  revalidatePath("/equipos");
  return { status: "success", message: "Equipo actualizado." };
}
