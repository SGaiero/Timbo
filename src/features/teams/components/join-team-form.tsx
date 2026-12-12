"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { joinTeam } from "@/features/teams/actions";

export function JoinTeamForm({ initialToken = "" }: { initialToken?: string }) {
  const [state, formAction] = useActionState(joinTeam, initialFormState);

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          id="invite-token"
          name="token"
          defaultValue={initialToken}
          placeholder="Pegá el código o link de invitación para sumarte a un equipo"
          aria-label="Código de invitación"
          required
          autoComplete="off"
          className="flex-1"
        />
        <SubmitButton
          label="Unirme"
          pendingLabel="Entrando..."
          variant="secondary"
          className="shrink-0"
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
    </form>
  );
}
