"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { recordMatchScore } from "@/features/matchmaking/actions";

export function RecordMatchScoreForm({
  matchId,
  homeTeamName,
  awayTeamName,
  defaultHomeScore,
  defaultAwayScore,
}: {
  matchId: string;
  homeTeamName: string;
  awayTeamName: string;
  defaultHomeScore: number | null;
  defaultAwayScore: number | null;
}) {
  const [state, action] = useActionState(recordMatchScore, initialFormState);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="matchId" value={matchId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="homeScore">{homeTeamName}</Label>
          <Input
            id="homeScore"
            name="homeScore"
            type="number"
            min={0}
            max={99}
            required
            defaultValue={defaultHomeScore ?? 0}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="awayScore">{awayTeamName}</Label>
          <Input
            id="awayScore"
            name="awayScore"
            type="number"
            min={0}
            max={99}
            required
            defaultValue={defaultAwayScore ?? 0}
          />
        </div>
      </div>

      <FormAlert status={state.status} message={state.message} />

      <div className="flex justify-end">
        <SubmitButton
          label={
            defaultHomeScore !== null
              ? "Actualizar resultado"
              : "Guardar resultado"
          }
          pendingLabel="Guardando..."
        />
      </div>
    </form>
  );
}
