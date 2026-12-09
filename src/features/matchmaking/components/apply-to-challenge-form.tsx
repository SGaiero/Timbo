"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { applyToChallenge } from "@/features/matchmaking/actions";

type TeamOption = { id: string; name: string; format: string };

export function ApplyToChallengeForm({
  challengeId,
  teams,
}: {
  challengeId: string;
  teams: TeamOption[];
}) {
  const [state, formAction] = useActionState(applyToChallenge, initialFormState);

  if (teams.length === 0) {
    return (
      <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
        No tenés un equipo del mismo formato disponible para postularte. Podés{" "}
        <a href="/equipos" className="font-medium text-accent hover:underline">
          crear uno
        </a>
        .
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`apply-team-${challengeId}`}>Tu equipo</Label>
        <Select id={`apply-team-${challengeId}`} name="teamId" required defaultValue="">
          <option value="" disabled>
            Elegí con qué equipo jugás
          </option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name} · {team.format.toUpperCase()}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`apply-message-${challengeId}`}>Mensaje (opcional)</Label>
        <Input
          id={`apply-message-${challengeId}`}
          name="message"
          maxLength={240}
          placeholder="Somos del barrio, jugamos los jueves..."
        />
      </div>
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Postular mi equipo" pendingLabel="Enviando..." />
    </form>
  );
}
