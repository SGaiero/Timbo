"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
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

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          name="bookingId"
          required
          defaultValue=""
          aria-label="Elegí la reserva"
          className="flex-1"
        >
          <option value="" disabled>
            Elegí una reserva
          </option>
          {bookings.map((booking) => (
            <option key={booking.id} value={booking.id}>
              {formatDateTime(booking.startsAt)} · {booking.venueName} ·{" "}
              {booking.courtName}
            </option>
          ))}
        </Select>
        <SubmitButton
          label="Vincular"
          pendingLabel="Vinculando..."
          size="md"
          variant="secondary"
          className="shrink-0 sm:w-auto"
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
    </form>
  );
}
