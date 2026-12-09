"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateTeam } from "@/features/teams/actions";

export function EditTeamForm({
  teamId,
  defaultName,
  defaultDescription,
}: {
  teamId: string;
  defaultName: string;
  defaultDescription: string;
}) {
  const [state, formAction] = useActionState(updateTeam, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="teamId" value={teamId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-team-name">Nombre</Label>
        <Input
          id="edit-team-name"
          name="name"
          defaultValue={defaultName}
          required
          minLength={2}
          maxLength={60}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-team-description">Descripción</Label>
        <Textarea
          id="edit-team-description"
          name="description"
          defaultValue={defaultDescription}
          maxLength={400}
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Guardar cambios" pendingLabel="Guardando..." size="sm" />
    </form>
  );
}
