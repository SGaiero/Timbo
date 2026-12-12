"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { WEEKDAYS, weekdayLabel } from "@/core/utils/datetime";
import { formatARS } from "@/core/utils/format";
import { updateAvailability, updateRate } from "@/features/venues/actions";
import {
  DeleteAvailabilityButton,
  DeleteRateButton,
} from "@/features/venues/components/court-admin-buttons";
import type { CourtAvailability, CourtRate } from "@/features/venues/data/queries";

export function EditableRateRow({ rate }: { rate: CourtRate }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [state, formAction] = useActionState(updateRate, initialFormState);

  useEffect(() => {
    if (state.status === "success") {
      setEditing(false);
      router.refresh();
    }
  }, [state.status, router]);

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
        <span className="text-muted">
          {weekdayLabel(rate.weekday)} · {rate.startsAt.slice(0, 5)}–
          {rate.endsAt.slice(0, 5)}
        </span>
        <span className="flex items-center gap-2.5">
          <span className="font-semibold text-foreground">
            {formatARS(rate.pricePerHour)}/h
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-medium text-accent hover:underline"
          >
            Editar
          </button>
          <DeleteRateButton rateId={rate.id} />
        </span>
      </li>
    );
  }

  return (
    <li className="py-2 text-xs">
      <form action={formAction} className="flex flex-col gap-2.5">
        <input type="hidden" name="rateId" value={rate.id} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor={`edit-rate-weekday-${rate.id}`}>Día</Label>
            <Select
              id={`edit-rate-weekday-${rate.id}`}
              name="weekday"
              defaultValue={rate.weekday === null ? "" : String(rate.weekday)}
            >
              <option value="">Base (todos)</option>
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-rate-start-${rate.id}`}>Desde</Label>
            <Input
              id={`edit-rate-start-${rate.id}`}
              name="startsAt"
              defaultValue={rate.startsAt.slice(0, 5)}
              pattern="\d{2}:\d{2}"
              inputMode="numeric"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-rate-end-${rate.id}`}>Hasta</Label>
            <Input
              id={`edit-rate-end-${rate.id}`}
              name="endsAt"
              defaultValue={rate.endsAt.slice(0, 5)}
              pattern="\d{2}:\d{2}"
              inputMode="numeric"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-rate-price-${rate.id}`}>$/hora</Label>
            <Input
              id={`edit-rate-price-${rate.id}`}
              name="pricePerHour"
              type="number"
              min={0}
              step={100}
              defaultValue={rate.pricePerHour}
              inputMode="numeric"
              required
            />
          </div>
        </div>
        <FormAlert status={state.status} message={state.message} />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="h-8 rounded-sm border border-line px-2.5 text-xs font-medium text-muted hover:bg-surface hover:text-foreground"
          >
            Cancelar
          </button>
          <SubmitButton
            label="Guardar"
            pendingLabel="Guardando..."
            size="sm"
            variant="secondary"
          />
        </div>
      </form>
    </li>
  );
}

export function EditableAvailabilityRow({ slot }: { slot: CourtAvailability }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [state, formAction] = useActionState(updateAvailability, initialFormState);

  useEffect(() => {
    if (state.status === "success") {
      setEditing(false);
      router.refresh();
    }
  }, [state.status, router]);

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
        <span className="text-muted">
          {weekdayLabel(slot.weekday)} · {slot.opensAt.slice(0, 5)}–
          {slot.closesAt.slice(0, 5)} · {slot.slotMinutes} min
        </span>
        <span className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-medium text-accent hover:underline"
          >
            Editar
          </button>
          <DeleteAvailabilityButton availabilityId={slot.id} />
        </span>
      </li>
    );
  }

  return (
    <li className="py-2 text-xs">
      <form action={formAction} className="flex flex-col gap-2.5">
        <input type="hidden" name="availabilityId" value={slot.id} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor={`edit-slot-weekday-${slot.id}`}>Día</Label>
            <Select
              id={`edit-slot-weekday-${slot.id}`}
              name="weekday"
              defaultValue={String(slot.weekday)}
              required
            >
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-slot-open-${slot.id}`}>Abre</Label>
            <Input
              id={`edit-slot-open-${slot.id}`}
              name="opensAt"
              defaultValue={slot.opensAt.slice(0, 5)}
              pattern="\d{2}:\d{2}"
              inputMode="numeric"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-slot-close-${slot.id}`}>Cierra</Label>
            <Input
              id={`edit-slot-close-${slot.id}`}
              name="closesAt"
              defaultValue={slot.closesAt.slice(0, 5)}
              pattern="\d{2}:\d{2}"
              inputMode="numeric"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={`edit-slot-min-${slot.id}`}>Duración</Label>
            <Select
              id={`edit-slot-min-${slot.id}`}
              name="slotMinutes"
              defaultValue={String(slot.slotMinutes)}
            >
              <option value="30">30 min</option>
              <option value="60">60 min</option>
              <option value="90">90 min</option>
              <option value="120">120 min</option>
            </Select>
          </div>
        </div>
        <FormAlert status={state.status} message={state.message} />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="h-8 rounded-sm border border-line px-2.5 text-xs font-medium text-muted hover:bg-surface hover:text-foreground"
          >
            Cancelar
          </button>
          <SubmitButton
            label="Guardar"
            pendingLabel="Guardando..."
            size="sm"
            variant="secondary"
          />
        </div>
      </form>
    </li>
  );
}
