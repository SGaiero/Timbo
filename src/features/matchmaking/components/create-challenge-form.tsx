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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-foreground-secondary">
          ¿Quién puede verlo?
        </legend>
        <label className="flex cursor-pointer items-start gap-2 rounded-sm border border-line px-3 py-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="public"
            defaultChecked
            className="mt-0.5 size-4 accent-[var(--accent-primary)]"
          />
          <span>
            <span className="font-medium">Público</span>
            <span className="block text-xs text-muted">
              Aparece en “Buscar partido” para que cualquier equipo se postule.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 rounded-sm border border-line px-3 py-2 text-sm">
          <input
            type="radio"
            name="visibility"
            value="private"
            className="mt-0.5 size-4 accent-[var(--accent-primary)]"
          />
          <span>
            <span className="font-medium">Privado</span>
            <span className="block text-xs text-muted">
              No aparece en la lista pública. Invitá al rival desde la app o pasale el
              link.
            </span>
          </span>
        </label>
      </fieldset>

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
      <SubmitButton label="Crear desafío" pendingLabel="Creando..." />
      <p className="text-xs text-muted">
        Después vas a poder reservar la cancha y vincularla desde el detalle. Si elegís
        privado, te llevamos directo a invitar al rival.
      </p>
    </form>
  );
}
