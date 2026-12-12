"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { WEEKDAYS } from "@/core/utils/datetime";
import { addRate } from "@/features/venues/actions";

export function AddRateForm({ courtId }: { courtId: string }) {
  const [state, formAction] = useActionState(addRate, initialFormState);
  const [byTimeRange, setByTimeRange] = useState(false);

  return (
    <form action={formAction} className="flex flex-1 flex-col gap-3">
      <input type="hidden" name="courtId" value={courtId} />
      {!byTimeRange ? (
        <>
          <input type="hidden" name="startsAt" value="00:00" />
          <input type="hidden" name="endsAt" value="24:00" />
        </>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`rate-weekday-${courtId}`}>Aplica a</Label>
          <Select
            id={`rate-weekday-${courtId}`}
            name="weekday"
            defaultValue=""
          >
            <option value="">Todos los días</option>
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`rate-price-${courtId}`}>Precio por hora ($)</Label>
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

      {byTimeRange ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`rate-start-${courtId}`}>Desde hora</Label>
            <Input
              id={`rate-start-${courtId}`}
              name="startsAt"
              defaultValue="18:00"
              pattern="\d{2}:\d{2}"
              placeholder="HH:MM"
              inputMode="numeric"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`rate-end-${courtId}`}>Hasta hora</Label>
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
        </div>
      ) : null}

      <label className="flex items-center gap-2 text-xs text-muted">
        <input
          type="checkbox"
          checked={byTimeRange}
          onChange={(e) => setByTimeRange(e.target.checked)}
          className="size-3.5 accent-[var(--accent-primary)]"
        />
        Cobrar distinto según horario (ej: día vs. noche con luz)
      </label>

      <div className="mt-auto space-y-2 pt-1">
        <FormAlert status={state.status} message={state.message} />
        <SubmitButton
          label="Agregar tarifa"
          pendingLabel="Guardando..."
          size="sm"
          variant="secondary"
        />
      </div>
    </form>
  );
}
