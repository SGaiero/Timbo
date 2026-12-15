"use server";

import { revalidatePath } from "next/cache";
import { getRequestSiteUrl } from "@/core/config/site-url";
import { businessMessage } from "@/core/errors/business-errors";
import type { Result } from "@/core/result/result";
import { err, ok } from "@/core/result/result";
import {
  createBookingCheckoutPreference,
  createChallengeSplitCheckoutPreference,
  refundBookingMercadoPagoPayments,
} from "@/features/billing/booking-mercadopago";
import {
  flushNotificationsSoon,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingCreated,
} from "@/features/notifications/service";
import { formatManualBookingNotes } from "@/features/bookings/manual-notes";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

type Booking = Database["public"]["Tables"]["bookings"]["Row"];

export type Slot = {
  start: string;
  end: string;
  price: number;
};

function revalidateBookings() {
  revalidatePath("/reservas");
  revalidatePath("/panel");
  revalidatePath("/panel/reservas");
}

function calculateOnlineAmount(priceTotal: number, depositPercent: number | null | undefined): number {
  const pct = Math.min(100, Math.max(10, depositPercent ?? 100));
  return Math.round((priceTotal * pct) / 100 * 100) / 100;
}

/**
 * Un fallo de notificaciones nunca debe tumbar la reserva: el flujo principal
 * ya quedó persistido y el cron reintenta lo que haya quedado en cola.
 */
async function queueNotifications(run: () => Promise<number>) {
  try {
    const queued = await run();
    if (queued > 0) flushNotificationsSoon(queued);
  } catch (error) {
    console.error("[bookings] no se pudieron encolar notificaciones:", error);
  }
}

export async function fetchAvailableSlots(
  courtId: string,
  date: string,
): Promise<Result<Slot[]>> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return err("Fecha inválida.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("available_slots", {
    p_court_id: courtId,
    p_date: date,
  });

  if (error) return err(businessMessage(error));
  if (!data) return ok([]);

  return ok(
    data.map((slot) => ({
      start: slot.slot_start,
      end: slot.slot_end,
      price: slot.price,
    })),
  );
}

export type CreateBookingInput = {
  courtId: string;
  startsAt: string;
  endsAt: string;
  teamId?: string;
  notes?: string;
  splitWithRival?: boolean;
};

export type CreateBookingResult = {
  booking: Booking;
  checkoutUrl?: string;
  challengeId?: string;
};

export async function createBooking(
  input: CreateBookingInput,
): Promise<Result<CreateBookingResult>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para reservar.");

  const { data: courtInfo } = await supabase
    .from("courts")
    .select("name,format,venues(id,name,city_id,mp_connected,deposit_percent)")
    .eq("id", input.courtId)
    .maybeSingle();

  const venueInfo = courtInfo?.venues ?? null;
  const requirePayment = Boolean(venueInfo?.mp_connected && getServiceRoleKey());
  const isSplitChallenge = Boolean(
    input.splitWithRival && input.teamId && requirePayment && venueInfo,
  );

  let teamName = "Equipo";
  if (isSplitChallenge && input.teamId) {
    const { data: team } = await supabase
      .from("teams")
      .select("name,format")
      .eq("id", input.teamId)
      .maybeSingle();
    if (!team) return err("No encontramos tu equipo.");
    if (courtInfo && team.format !== courtInfo.format) {
      return err("El formato de tu equipo no coincide con esta cancha.");
    }
    teamName = team.name;

    const startsMs = new Date(input.startsAt).getTime();
    if (startsMs - Date.now() < 2 * 60 * 60 * 1000) {
      return err(
        "Para dividir 50/50 con rival el turno debe ser al menos 2 horas antes.",
      );
    }
  }

  const { data, error } = await supabase.rpc("create_booking", {
    p_court_id: input.courtId,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    ...(input.teamId ? { p_team_id: input.teamId } : {}),
    ...(input.notes ? { p_notes: input.notes } : {}),
    p_require_payment: requirePayment,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos crear la reserva.");

  if (isSplitChallenge && input.teamId && venueInfo && data.price_total > 0) {
    let createdChallengeId: string | null = null;
    try {
      const { data: challenge, error: challengeError } = await supabase
        .from("challenges")
        .insert({
          team_id: input.teamId,
          created_by: user.id,
          city_id: venueInfo.city_id,
          window_start: data.starts_at,
          window_end: data.ends_at,
          split_cost: true,
          visibility: "public",
          ...(input.notes ? { notes: input.notes } : {}),
        })
        .select("id")
        .single();

      if (challengeError || !challenge) {
        throw new Error(
          challengeError
            ? businessMessage(challengeError)
            : "No pudimos publicar el partido.",
        );
      }
      createdChallengeId = challenge.id;

      const { error: attachError } = await supabase.rpc(
        "attach_booking_to_challenge",
        {
          p_challenge_id: challenge.id,
          p_booking_id: data.id,
        },
      );
      if (attachError) {
        throw new Error(businessMessage(attachError));
      }

      const halfAmount = Math.round((data.price_total / 2) * 100) / 100;
      const siteUrl = await getRequestSiteUrl();
      const checkout = await createChallengeSplitCheckoutPreference({
        challengeId: challenge.id,
        teamId: input.teamId,
        teamName,
        side: "home",
        venueId: venueInfo.id,
        venueName: venueInfo.name,
        courtName: courtInfo?.name ?? "Cancha",
        amount: halfAmount,
        payerEmail: user.email ?? null,
        siteUrl,
      });

      const admin = createAdminClient();
      await admin
        .from("bookings")
        .update({ mp_preference_id: checkout.preferenceId })
        .eq("id", data.id);

      revalidateBookings();
      revalidatePath("/buscar-partido");
      return ok({
        booking: data,
        checkoutUrl: checkout.checkoutUrl,
        challengeId: challenge.id,
      });
    } catch (splitError) {
      if (createdChallengeId) {
        await supabase.rpc("cancel_challenge", {
          p_challenge_id: createdChallengeId,
        });
      }
      await supabase.rpc("cancel_booking", {
        p_booking_id: data.id,
        p_reason: "Error al iniciar pago 50/50",
      });
      const message =
        splitError instanceof Error
          ? splitError.message
          : "No pudimos iniciar el pago en Mercado Pago.";
      return err(message);
    }
  }

  if (requirePayment && venueInfo && data.price_total > 0) {
    try {
      const siteUrl = await getRequestSiteUrl();
      const amountToPay = calculateOnlineAmount(
        data.price_total,
        venueInfo.deposit_percent,
      );
      const checkout = await createBookingCheckoutPreference({
        bookingId: data.id,
        venueId: venueInfo.id,
        venueName: venueInfo.name,
        courtName: courtInfo?.name ?? "Cancha",
        amount: amountToPay,
        payerEmail: user.email ?? null,
        siteUrl,
      });

      const admin = createAdminClient();
      await admin
        .from("bookings")
        .update({ mp_preference_id: checkout.preferenceId })
        .eq("id", data.id);

      revalidateBookings();
      return ok({ booking: data, checkoutUrl: checkout.checkoutUrl });
    } catch (mpError) {
      await supabase.rpc("cancel_booking", {
        p_booking_id: data.id,
        p_reason: "Error al iniciar Mercado Pago",
      });
      const message =
        mpError instanceof Error
          ? mpError.message
          : "No pudimos iniciar el pago en Mercado Pago.";
      return err(message);
    }
  }

  revalidateBookings();
  await queueNotifications(() => notifyBookingCreated(data.id));
  return ok({ booking: data });
}

export async function retryBookingPayment(
  bookingId: string,
): Promise<Result<{ checkoutUrl: string }>> {
  if (!bookingId) return err("Reserva inválida.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SECRET_KEY en el servidor.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: booking, error } = await supabase
    .from("bookings")
    .select(
      "id,status,payment_status,price_total,profile_id,courts(name,venues(id,name,mp_connected,deposit_percent))",
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (error || !booking) return err("No encontramos esa reserva.");
  if (booking.profile_id !== user.id) {
    return err("Solo quien reservó puede pagar este turno.");
  }
  if (booking.status !== "pending" || booking.payment_status === "approved") {
    return err("Esta reserva ya no tiene un pago pendiente.");
  }
  const venueInfo = booking.courts?.venues ?? null;
  if (!venueInfo?.mp_connected) {
    return err("El complejo no tiene Mercado Pago conectado.");
  }
  if (booking.price_total <= 0) {
    return err("Esta reserva no tiene monto a cobrar.");
  }

  try {
    const siteUrl = await getRequestSiteUrl();
    const amountToPay = calculateOnlineAmount(
      booking.price_total,
      venueInfo.deposit_percent,
    );
    const checkout = await createBookingCheckoutPreference({
      bookingId: booking.id,
      venueId: venueInfo.id,
      venueName: venueInfo.name,
      courtName: booking.courts?.name ?? "Cancha",
      amount: amountToPay,
      payerEmail: user.email ?? null,
      siteUrl,
    });

    const admin = createAdminClient();
    await admin
      .from("bookings")
      .update({ mp_preference_id: checkout.preferenceId })
      .eq("id", booking.id);

    revalidateBookings();
    return ok({ checkoutUrl: checkout.checkoutUrl });
  } catch (mpError) {
    const message =
      mpError instanceof Error
        ? mpError.message
        : "No pudimos iniciar el pago en Mercado Pago.";
    return err(message);
  }
}

export type CreateManualBookingInput = {
  courtId: string;
  startsAt: string;
  endsAt: string;
  customerName: string;
  customerPhone?: string;
  notes?: string;
};

/**
 * Carga una reserva manual (WhatsApp, teléfono o mostrador) desde el panel del
 * complejo y la deja confirmada al instante sin hold de 15 minutos.
 */
export async function createManualBooking(
  input: CreateManualBookingInput,
): Promise<Result<Booking>> {
  const customerName = input.customerName.trim();
  if (customerName.length < 2) {
    return err("Ingresá el nombre del cliente o equipo.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para cargar reservas.");

  const formattedNotes = formatManualBookingNotes({
    customerName,
    ...(input.customerPhone ? { customerPhone: input.customerPhone } : {}),
    ...(input.notes ? { notes: input.notes } : {}),
  });

  const { data: created, error: createError } = await supabase.rpc(
    "create_booking",
    {
      p_court_id: input.courtId,
      p_starts_at: input.startsAt,
      p_ends_at: input.endsAt,
      p_notes: formattedNotes,
    },
  );

  if (createError) return err(businessMessage(createError));
  if (!created) return err("No pudimos cargar la reserva.");

  if (created.status === "pending") {
    const { data: confirmed, error: confirmError } = await supabase.rpc(
      "confirm_booking",
      { p_booking_id: created.id },
    );
    if (confirmError) {
      await supabase.rpc("cancel_booking", {
        p_booking_id: created.id,
        p_reason: "Error al confirmar reserva manual",
      });
      return err(businessMessage(confirmError));
    }
    revalidateBookings();
    return ok(confirmed ?? created);
  }

  revalidateBookings();
  return ok(created);
}

export type CreateRecurringManualBookingsInput = CreateManualBookingInput & {
  weeks: number;
};

export type RecurringManualBookingsResult = {
  seriesId: string;
  createdCount: number;
  skippedDates: string[];
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export async function createRecurringManualBookings(
  input: CreateRecurringManualBookingsInput,
): Promise<Result<RecurringManualBookingsResult>> {
  const customerName = input.customerName.trim();
  if (customerName.length < 2) {
    return err("Ingresá el nombre del cliente o equipo.");
  }
  const weeks = Math.min(24, Math.max(2, Math.floor(input.weeks)));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para cargar reservas.");

  const { data: court } = await supabase
    .from("courts")
    .select("venue_id")
    .eq("id", input.courtId)
    .maybeSingle();
  if (!court) return err("No encontramos esa cancha.");

  const startDate = new Date(input.startsAt);
  const endDate = new Date(input.endsAt);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return err("Horario inválido.");
  }

  const startsArg = new Date(startDate.getTime() - 3 * 60 * 60 * 1000);
  const endsArg = new Date(endDate.getTime() - 3 * 60 * 60 * 1000);
  const weekday = startsArg.getUTCDay();
  const startsTime = startsArg.toISOString().slice(11, 16);
  const endsTime = endsArg.toISOString().slice(11, 16);

  const { data: series, error: seriesError } = await supabase
    .from("booking_series")
    .insert({
      venue_id: court.venue_id,
      court_id: input.courtId,
      customer_name: customerName,
      customer_phone: input.customerPhone?.trim() || null,
      notes: input.notes?.trim() || null,
      weekday,
      starts_time: startsTime,
      ends_time: endsTime,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (seriesError || !series) {
    return err(
      seriesError
        ? businessMessage(seriesError)
        : "No pudimos crear la serie de turnos fijos.",
    );
  }

  const formattedNotes = formatManualBookingNotes({
    customerName,
    ...(input.customerPhone ? { customerPhone: input.customerPhone } : {}),
    ...(input.notes ? { notes: input.notes } : {}),
  });

  let createdCount = 0;
  const skippedDates: string[] = [];

  for (let i = 0; i < weeks; i++) {
    const slotStart = new Date(startDate.getTime() + i * WEEK_MS).toISOString();
    const slotEnd = new Date(endDate.getTime() + i * WEEK_MS).toISOString();

    const { data: created, error: createError } = await supabase.rpc(
      "create_booking",
      {
        p_court_id: input.courtId,
        p_starts_at: slotStart,
        p_ends_at: slotEnd,
        p_notes: formattedNotes,
      },
    );

    if (createError || !created) {
      skippedDates.push(slotStart.slice(0, 10));
      continue;
    }

    if (created.status === "pending") {
      await supabase.rpc("confirm_booking", { p_booking_id: created.id });
    }

    await supabase
      .from("bookings")
      .update({ series_id: series.id })
      .eq("id", created.id);

    createdCount++;
  }

  if (createdCount === 0) {
    await supabase.from("booking_series").delete().eq("id", series.id);
    return err("Todos los horarios de esa serie ya están ocupados.");
  }

  revalidateBookings();
  return ok({
    seriesId: series.id,
    createdCount,
    skippedDates,
  });
}

export async function cancelBookingSeriesFuture(
  seriesId: string,
): Promise<Result<{ cancelledCount: number }>> {
  if (!seriesId) return err("Serie inválida.");

  const supabase = await createClient();
  const { data: upcoming, error } = await supabase
    .from("bookings")
    .select("id")
    .eq("series_id", seriesId)
    .in("status", ["pending", "confirmed"])
    .gte("starts_at", new Date().toISOString());

  if (error) return err(businessMessage(error));
  if (!upcoming || upcoming.length === 0) {
    return err("No hay turnos futuros activos en esta serie.");
  }

  let cancelledCount = 0;
  for (const row of upcoming) {
    const { error: cancelError } = await supabase.rpc("cancel_booking", {
      p_booking_id: row.id,
      p_reason: "Turno fijo dado de baja",
    });
    if (!cancelError) cancelledCount++;
  }

  revalidateBookings();
  return ok({ cancelledCount });
}

export async function markBookingVenuePaid(
  bookingId: string,
  amount?: number,
): Promise<Result<Booking>> {
  if (!bookingId) return err("Reserva inválida.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_booking_venue_paid", {
    p_booking_id: bookingId,
    ...(amount !== undefined ? { p_amount: amount } : {}),
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos registrar el cobro en cancha.");

  revalidateBookings();
  return ok(data);
}

export async function cancelBooking(bookingId: string): Promise<Result<Booking>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos cancelar la reserva.");

  if (
    (data.payment_status === "partial" || data.payment_status === "approved") &&
    getServiceRoleKey()
  ) {
    try {
      const admin = createAdminClient();
      const { data: court } = await admin
        .from("courts")
        .select("venue_id")
        .eq("id", data.court_id)
        .maybeSingle();
      if (court?.venue_id) {
        const refundResult = await refundBookingMercadoPagoPayments(
          data.id,
          court.venue_id,
        );
        if (refundResult.errors.length > 0) {
          console.error(
            "[bookings] Error reembolsando pagos de Mercado Pago:",
            refundResult.errors,
          );
        }
      }
    } catch (refundError) {
      console.error(
        "[bookings] Error inesperado reembolsando pagos:",
        refundError,
      );
    }
  }

  revalidateBookings();
  await queueNotifications(() => notifyBookingCancelled(data.id, user?.id ?? null));
  return ok(data);
}

export async function confirmBooking(bookingId: string): Promise<Result<Booking>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_booking", {
    p_booking_id: bookingId,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos confirmar la reserva.");

  revalidateBookings();
  await queueNotifications(() => notifyBookingConfirmed(data.id));
  return ok(data);
}

/** Marca el turno como jugado o como “no vino”. Solo staff del complejo. */
export async function setBookingOutcome(
  bookingId: string,
  outcome: "completed" | "no_show",
): Promise<Result<Booking>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_booking_outcome", {
    p_booking_id: bookingId,
    p_status: outcome,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos cerrar la reserva.");

  revalidateBookings();
  return ok(data);
}
