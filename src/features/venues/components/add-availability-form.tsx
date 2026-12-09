"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { WEEKDAYS } from "@/core/utils/datetime";
import { initialFormState } from "@/core/forms/form-state";
import { addAvailability } from "@/features/venues/actions";

export function AddAvailabilityForm({ courtId }: { courtId: string }) {
  const [state, formAction] = useActionState(addAvailability, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="courtId" value={courtId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <Label htmlFor={`availability-weekday-${courtId}`}>Día</Label>
          <Select
            id={`availability-weekday-${courtId}`}
            name="weekday"
            defaultValue="1"
            required
          >
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`availability-open-${courtId}`}>Abre</Label>
          <Input
            id={`availability-open-${courtId}`}
            name="opensAt"
            defaultValue="08:00"
            pattern="\d{2}:\d{2}"
            placeholder="HH:MM"
            inputMode="numeric"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`availability-close-${courtId}`}>Cierra</Label>
          <Input
            id={`availability-close-${courtId}`}
            name="closesAt"
            defaultValue="23:00"
            pattern="\d{2}:\d{2}"
            placeholder="HH:MM"
            inputMode="numeric"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`availability-slot-${courtId}`}>Duración</Label>
          <Select
            id={`availability-slot-${courtId}`}
            name="slotMinutes"
            defaultValue="60"
          >
            <option value="30">30 min</option>
            <option value="60">60 min</option>
            <option value="90">90 min</option>
            <option value="120">120 min</option>
          </Select>
        </div>
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Agregar franja" pendingLabel="Guardando..." size="sm" variant="secondary" />
    </form>
  );
}
