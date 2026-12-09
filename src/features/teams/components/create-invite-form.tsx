"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createInvite } from "@/features/teams/actions";

export function CreateInviteForm({ teamId }: { teamId: string }) {
  const [state, formAction] = useActionState(createInvite, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="teamId" value={teamId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-uses">Usos máximos</Label>
          <Input
            id="invite-uses"
            name="maxUses"
            type="number"
            min={1}
            max={99}
            placeholder="Sin límite"
            inputMode="numeric"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="invite-days">Vence en (días)</Label>
          <Input
            id="invite-days"
            name="days"
            type="number"
            min={1}
            max={365}
            placeholder="Sin vencimiento"
            inputMode="numeric"
          />
        </div>
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Generar link" pendingLabel="Generando..." size="sm" />
    </form>
  );
}
