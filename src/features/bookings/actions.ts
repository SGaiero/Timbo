"use server";

import { revalidatePath } from "next/cache";
import { getRequestSiteUrl } from "@/core/config/site-url";
import { businessMessage } from "@/core/errors/business-errors";
import type { Result } from "@/core/result/result";
import { err, ok } from "@/core/result/result";
import {
  createBookingCheckoutPreference,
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
    .select("name,venues(id,name,mp_connected)")
    .eq("id", input.courtId)
    .maybeSingle();

  const venueInfo = courtInfo?.venues ?? null;
  const requirePayment = Boolean(venueInfo?.mp_connected && getServiceRoleKey());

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

  if (
    requirePayment &&
    venueInfo &&
    data.price_total > 0 &&
    !(input.splitWithRival && input.teamId)
  ) {
    try {
      const siteUrl = await getRequestSiteUrl();
      const checkout = await createBookingCheckoutPreference({
        bookingId: data.id,
        venueId: venueInfo.id,
        venueName: venueInfo.name,
        courtName: courtInfo?.name ?? "Cancha",
        amount: data.price_total,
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
      "id,status,payment_status,price_total,profile_id,courts(name,venues(id,name,mp_connected))",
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
    const checkout = await createBookingCheckoutPreference({
      bookingId: booking.id,
      venueId: venueInfo.id,
      venueName: venueInfo.name,
      courtName: booking.courts?.name ?? "Cancha",
      amount: booking.price_total,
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
