"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createChallenge } from "@/features/matchmaking/actions";
import type { CityOption } from "@/features/profile/data/queries";

type TeamOption = { id: string; name: string; format: string };

export function CreateChallengeForm({
  teams,
  cities,
}: {
  teams: TeamOption[];
  cities: CityOption[];
}) {
  const [state, formAction] = useActionState(createChallenge, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="challenge-team">Equipo</Label>
        <Select id="challenge-team" name="teamId" required defaultValue="">
          <option value="" disabled>
            Elegí tu equipo
          </option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name} · {team.format.toUpperCase()}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="challenge-city">Ciudad</Label>
        <Select id="challenge-city" name="cityId" required defaultValue="">
          <option value="" disabled>
            Elegí la ciudad del partido
          </option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-start">Desde</Label>
          <Input
            id="challenge-start"
            name="windowStart"
            type="datetime-local"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="challenge-end">Hasta</Label>
          <Input id="challenge-end" name="windowEnd" type="datetime-local" required />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground-secondary">
        <input
          type="checkbox"
          name="splitCost"
          defaultChecked
          className="size-4 accent-[var(--accent-primary)]"
        />
        Dividir el costo de la cancha entre los dos equipos
      </label>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="challenge-notes">Notas (opcional)</Label>
        <Textarea
          id="challenge-notes"
          name="notes"
          maxLength={400}
          placeholder="Nivel, barrio, si llevan pecheras..."
        />
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Publicar desafío" pendingLabel="Publicando..." />
      <p className="text-xs text-muted">
        Podés reservar la cancha y vincularla después desde el detalle del desafío.
      </p>
    </form>
  );
}
