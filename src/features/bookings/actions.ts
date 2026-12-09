"use server";

import { revalidatePath } from "next/cache";
import { businessMessage } from "@/core/errors/business-errors";
import type { Result } from "@/core/result/result";
import { err, ok } from "@/core/result/result";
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
  return ok(data);
}

export async function cancelBooking(bookingId: string): Promise<Result<Booking>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos cancelar la reserva.");

  revalidateBookings();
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
  return ok(data);
}
