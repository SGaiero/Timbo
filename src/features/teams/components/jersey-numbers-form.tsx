"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateJerseys } from "@/features/teams/actions";

type Member = {
  profileId: string;
  fullName: string;
  jerseyNumber: number | null;
  role: string;
};

export function JerseyNumbersForm({
  teamId,
  members,
}: {
  teamId: string;
  members: Member[];
}) {
  const [state, formAction] = useActionState(updateJerseys, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="teamId" value={teamId} />
      <ul className="space-y-2">
        {members.map((member) => (
          <li
            key={member.profileId}
            className="flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{member.fullName}</p>
              <p className="text-xs text-muted">
                {member.role === "captain" ? "Capitán" : "Jugador"}
              </p>
            </div>
            <Label htmlFor={`jersey-${member.profileId}`} className="sr-only">
              Dorsal de {member.fullName}
            </Label>
            <Input
              id={`jersey-${member.profileId}`}
              name={`jersey_${member.profileId}`}
              type="number"
              min={1}
              max={99}
              inputMode="numeric"
              defaultValue={member.jerseyNumber ?? ""}
              placeholder="—"
              className="w-20 shrink-0 text-center"
            />
          </li>
        ))}
      </ul>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Guardar dorsales" pendingLabel="Guardando..." size="sm" />
    </form>
  );
}
