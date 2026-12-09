"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { addBlackout } from "@/features/venues/actions";

export function AddBlackoutForm({
  courts,
}: {
  courts: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(addBlackout, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="blackout-court">Cancha</Label>
        <Select id="blackout-court" name="courtId" required defaultValue="">
          <option value="" disabled>
            Elegí la cancha
          </option>
          {courts.map((court) => (
            <option key={court.id} value={court.id}>
              {court.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="blackout-start">Desde</Label>
          <Input id="blackout-start" name="startsAt" type="datetime-local" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="blackout-end">Hasta</Label>
          <Input id="blackout-end" name="endsAt" type="datetime-local" required />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="blackout-reason">Motivo (opcional)</Label>
        <Input
          id="blackout-reason"
          name="reason"
          maxLength={160}
          placeholder="Feriado, mantenimiento, torneo..."
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Bloquear horario" pendingLabel="Bloqueando..." size="sm" variant="secondary" />
    </form>
  );
}
