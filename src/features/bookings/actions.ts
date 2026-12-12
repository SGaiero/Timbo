"use server";

import { revalidatePath } from "next/cache";
import { businessMessage } from "@/core/errors/business-errors";
import type { Result } from "@/core/result/result";
import { err, ok } from "@/core/result/result";
import {
  flushNotificationsSoon,
  notifyBookingCancelled,
  notifyBookingConfirmed,
  notifyBookingCreated,
} from "@/features/notifications/service";
import { formatManualBookingNotes } from "@/features/bookings/manual-notes";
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
};

export async function createBooking(
  input: CreateBookingInput,
): Promise<Result<Booking>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para reservar.");

  const { data, error } = await supabase.rpc("create_booking", {
    p_court_id: input.courtId,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    ...(input.teamId ? { p_team_id: input.teamId } : {}),
    ...(input.notes ? { p_notes: input.notes } : {}),
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos crear la reserva.");

  revalidateBookings();
  await queueNotifications(() => notifyBookingCreated(data.id));
  return ok(data);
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
