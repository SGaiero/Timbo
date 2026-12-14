"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { businessMessage } from "@/core/errors/business-errors";
import type { FormState } from "@/core/forms/form-state";
import { err, ok, type Result } from "@/core/result/result";
import { argentinaLocalToIso } from "@/core/utils/datetime";
import { getRequestSiteUrl } from "@/core/config/site-url";
import {
  createChallengeSplitCheckoutPreference,
  createMatchSplitCheckoutPreference,
  refundBookingMercadoPagoPayments,
} from "@/features/billing/booking-mercadopago";
import {
  searchTeamsForChallenge,
  type TeamSearchResult,
} from "@/features/matchmaking/data/queries";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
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
  const { data: challengeBefore } = await supabase
    .from("challenges")
    .select("booking_id")
    .eq("id", challengeId)
    .maybeSingle();

  const { error } = await supabase.rpc("cancel_challenge", {
    p_challenge_id: challengeId,
  });
  if (error) return err(businessMessage(error));

  if (challengeBefore?.booking_id && getServiceRoleKey()) {
    try {
      const admin = createAdminClient();
      const { data: booking } = await admin
        .from("bookings")
        .select("id,status,payment_status,courts(venue_id)")
        .eq("id", challengeBefore.booking_id)
        .maybeSingle();

      if (
        booking &&
        booking.status === "pending" &&
        (booking.payment_status === "partial" ||
          booking.payment_status === "pending")
      ) {
        if (booking.payment_status === "partial" && booking.courts?.venue_id) {
          await refundBookingMercadoPagoPayments(
            booking.id,
            booking.courts.venue_id,
          );
        }
        await admin
          .from("bookings")
          .update({
            status: "cancelled",
            cancellation_reason: "Partido cancelado por el equipo local",
            hold_expires_at: null,
          })
          .eq("id", booking.id);
      }
    } catch (refundError) {
      console.error(
        "[challenges] Error liberando/reembolsando reserva al cancelar desafío:",
        refundError,
      );
    }
  }

  revalidateChallenges(challengeId);
  revalidatePath("/reservas");
  revalidatePath("/panel/reservas");
  return ok(null);
}

export async function payChallengeSplitShare(
  challengeId: string,
  teamId: string,
): Promise<Result<{ checkoutUrl: string }>> {
  if (!challengeId || !teamId) return err("Partido o equipo inválido.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SECRET_KEY en el servidor.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: isCaptain } = await supabase.rpc("is_team_captain", {
    p_team_id: teamId,
  });
  if (!isCaptain) {
    return err("Solo el capitán del equipo puede pagar su mitad.");
  }

  const admin = createAdminClient();
  const [{ data: challenge }, { data: team }] = await Promise.all([
    admin
      .from("challenges")
      .select("id,status,team_id,split_cost,booking_id")
      .eq("id", challengeId)
      .maybeSingle(),
    admin.from("teams").select("id,name,format").eq("id", teamId).maybeSingle(),
  ]);

  if (!challenge) return err("No encontramos ese partido.");
  if (!team) return err("No encontramos tu equipo.");
  if (!challenge.split_cost || !challenge.booking_id) {
    return err("Este partido no tiene pago 50/50 activo.");
  }
  if (!["open", "negotiating"].includes(challenge.status)) {
    return err("Este partido ya no está disponible.");
  }

  const { data: booking } = await admin
    .from("bookings")
    .select(
      "id,status,payment_status,price_total,starts_at,courts(name,format,venues(id,name,mp_connected))",
    )
    .eq("id", challenge.booking_id)
    .maybeSingle();

  if (!booking) return err("No encontramos la reserva asociada.");
  if (booking.status !== "pending") {
    return err("La reserva ya no espera pago.");
  }
  if (booking.price_total <= 0) {
    return err("Esta reserva no tiene monto a cobrar.");
  }

  const venueInfo = booking.courts?.venues ?? null;
  if (!venueInfo?.mp_connected) {
    return err("El complejo no tiene Mercado Pago conectado.");
  }
  if (booking.courts && team.format !== booking.courts.format) {
    return err("El formato de tu equipo no coincide con esta cancha.");
  }

  const isHome = challenge.team_id === teamId;
  const side: "home" | "away" = isHome ? "home" : "away";

  if (isHome) {
    if (booking.payment_status === "partial" || booking.payment_status === "approved") {
      return err("Tu equipo ya pagó su mitad.");
    }
  } else {
    if (booking.payment_status !== "partial") {
      return err("El equipo local todavía no pagó su mitad.");
    }
    if (new Date(booking.starts_at).getTime() <= Date.now()) {
      return err("Este horario ya pasó.");
    }
  }

  const halfAmount = Math.round((booking.price_total / 2) * 100) / 100;

  try {
    const siteUrl = await getRequestSiteUrl();
    const checkout = await createChallengeSplitCheckoutPreference({
      challengeId: challenge.id,
      teamId: team.id,
      teamName: team.name,
      side,
      venueId: venueInfo.id,
      venueName: venueInfo.name,
      courtName: booking.courts?.name ?? "Cancha",
      amount: halfAmount,
      payerEmail: user.email ?? null,
      siteUrl,
    });

    return ok({ checkoutUrl: checkout.checkoutUrl });
  } catch (mpError) {
    const message =
      mpError instanceof Error
        ? mpError.message
        : "No pudimos iniciar el pago en Mercado Pago.";
    return err(message);
  }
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

export async function payMatchSplitShare(
  matchId: string,
  teamId: string,
): Promise<Result<{ checkoutUrl: string }>> {
  if (!matchId || !teamId) return err("Partido o equipo inválido.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SECRET_KEY en el servidor.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: isCaptain } = await supabase.rpc("is_team_captain", {
    p_team_id: teamId,
  });
  if (!isCaptain) {
    return err("Solo el capitán del equipo puede pagar su mitad.");
  }

  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("id,status,home_team_id,away_team_id,booking_id,challenge_id")
    .eq("id", matchId)
    .maybeSingle();

  if (matchError || !match) return err("No encontramos ese partido.");
  if (match.status === "cancelled") {
    return err("Este partido fue cancelado.");
  }

  const teamSide: "home" | "away" | null =
    match.home_team_id === teamId
      ? "home"
      : match.away_team_id === teamId
        ? "away"
        : null;

  if (!teamSide) {
    return err("Tu equipo no participa de este partido.");
  }

  if (match.challenge_id) {
    const { data: challenge } = await supabase
      .from("challenges")
      .select("split_cost")
      .eq("id", match.challenge_id)
      .maybeSingle();
    if (challenge && !challenge.split_cost) {
      return err("Este partido no tiene pago dividido configurado.");
    }
  }

  const [{ data: booking }, { data: team }] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "id,status,payment_status,price_total,courts(name,venues(id,name,mp_connected))",
      )
      .eq("id", match.booking_id)
      .maybeSingle(),
    supabase.from("teams").select("name").eq("id", teamId).maybeSingle(),
  ]);

  if (!booking) return err("No encontramos la reserva asociada.");
  if (booking.status !== "pending" && booking.status !== "confirmed") {
    return err("La reserva ya no está vigente.");
  }
  if (booking.payment_status === "approved") {
    return err("La cancha ya está paga en su totalidad.");
  }
  if (booking.price_total <= 0) {
    return err("Esta reserva no tiene monto a cobrar.");
  }

  const venueInfo = booking.courts?.venues ?? null;
  if (!venueInfo?.mp_connected) {
    return err("El complejo no tiene Mercado Pago conectado.");
  }

  const admin = createAdminClient();
  const { data: existingPayment } = await admin
    .from("booking_payments")
    .select("id")
    .eq("booking_id", booking.id)
    .eq("team_side", teamSide)
    .eq("status", "approved")
    .is("refunded_at", null)
    .maybeSingle();

  if (existingPayment) {
    return err("Tu equipo ya pagó su mitad de la cancha.");
  }

  const halfAmount = Math.round((booking.price_total / 2) * 100) / 100;

  try {
    const siteUrl = await getRequestSiteUrl();
    const checkout = await createMatchSplitCheckoutPreference({
      matchId: match.id,
      teamId,
      teamName: team?.name ?? "Equipo",
      venueId: venueInfo.id,
      venueName: venueInfo.name,
      courtName: booking.courts?.name ?? "Cancha",
      amount: halfAmount,
      payerEmail: user.email ?? null,
      siteUrl,
    });

    return ok({ checkoutUrl: checkout.checkoutUrl });
  } catch (mpError) {
    const message =
      mpError instanceof Error
        ? mpError.message
        : "No pudimos iniciar el pago en Mercado Pago.";
    return err(message);
  }
}
