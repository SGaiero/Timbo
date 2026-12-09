"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { joinTeam } from "@/features/teams/actions";

export function JoinTeamForm({ initialToken = "" }: { initialToken?: string }) {
  const [state, formAction] = useActionState(joinTeam, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="invite-token">Código de invitación</Label>
        <Input
          id="invite-token"
          name="token"
          defaultValue={initialToken}
          placeholder="Pegá el código o el link"
          required
          autoComplete="off"
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Unirme al equipo" pendingLabel="Entrando..." variant="secondary" />
    </form>
  );
}
