"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { formatDateTime } from "@/core/utils/format";
import { attachBooking } from "@/features/matchmaking/actions";

type BookingOption = {
  id: string;
  startsAt: string;
  venueName: string;
  courtName: string;
};

export function AttachBookingForm({
  challengeId,
  bookings,
}: {
  challengeId: string;
  bookings: BookingOption[];
}) {
  const [state, formAction] = useActionState(attachBooking, initialFormState);

  if (bookings.length === 0) {
    return (
      <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
        No tenés reservas vigentes para este equipo.{" "}
        <a href="/canchas" className="font-medium text-accent hover:underline">
          Reservá una cancha
        </a>{" "}
        y después vinculala acá.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`attach-${challengeId}`}>Reserva del equipo</Label>
        <Select id={`attach-${challengeId}`} name="bookingId" required defaultValue="">
          <option value="" disabled>
            Elegí una reserva
          </option>
          {bookings.map((booking) => (
            <option key={booking.id} value={booking.id}>
              {formatDateTime(booking.startsAt)} · {booking.venueName} · {booking.courtName}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted">
          Solo aparecen reservas que entran en la franja y son del formato del equipo.
        </p>
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton
        label="Vincular reserva"
        pendingLabel="Vinculando..."
        size="sm"
        variant="secondary"
      />
    </form>
  );
}
