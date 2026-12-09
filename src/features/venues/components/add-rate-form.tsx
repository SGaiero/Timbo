"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { WEEKDAYS } from "@/core/utils/datetime";
import { initialFormState } from "@/core/forms/form-state";
import { addRate } from "@/features/venues/actions";

export function AddRateForm({ courtId }: { courtId: string }) {
  const [state, formAction] = useActionState(addRate, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="courtId" value={courtId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <Label htmlFor={`rate-weekday-${courtId}`}>Día</Label>
          <Select
            id={`rate-weekday-${courtId}`}
            name="weekday"
            defaultValue=""
          >
            <option value="">Base (todos)</option>
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`rate-start-${courtId}`}>Desde</Label>
          <Input
            id={`rate-start-${courtId}`}
            name="startsAt"
            defaultValue="00:00"
            pattern="\d{2}:\d{2}"
            placeholder="HH:MM"
            inputMode="numeric"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`rate-end-${courtId}`}>Hasta</Label>
          <Input
            id={`rate-end-${courtId}`}
            name="endsAt"
            defaultValue="24:00"
            pattern="\d{2}:\d{2}"
            placeholder="HH:MM"
            inputMode="numeric"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`rate-price-${courtId}`}>$/hora</Label>
          <Input
            id={`rate-price-${courtId}`}
            name="pricePerHour"
            type="number"
            min={0}
            step={100}
            placeholder="20000"
            inputMode="numeric"
            required
          />
        </div>
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Agregar tarifa" pendingLabel="Guardando..." size="sm" variant="secondary" />
    </form>
  );
}
