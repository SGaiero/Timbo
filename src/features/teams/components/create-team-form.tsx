"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createTeam } from "@/features/teams/actions";
import type { CityOption } from "@/features/profile/data/queries";

export function CreateTeamForm({ cities }: { cities: CityOption[] }) {
  const [state, formAction] = useActionState(createTeam, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="team-name">Nombre del equipo</Label>
        <Input
          id="team-name"
          name="name"
          placeholder="Los Pibes FC"
          required
          minLength={2}
          maxLength={60}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="team-format">Formato</Label>
          <Select id="team-format" name="format" defaultValue="f5" required>
            <option value="f5">Fútbol 5</option>
            <option value="f7">Fútbol 7</option>
            <option value="f8">Fútbol 8</option>
            <option value="f11">Fútbol 11</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="team-city">Ciudad</Label>
          <Select id="team-city" name="cityId" required defaultValue="">
            <option value="" disabled>
              Elegí
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="team-description">Descripción (opcional)</Label>
        <Textarea
          id="team-description"
          name="description"
          maxLength={400}
          placeholder="Colores, barrio, día que suelen jugar..."
        />
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Crear equipo" pendingLabel="Creando..." />
    </form>
  );
}
