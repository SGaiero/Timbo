"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createVenue } from "@/features/venues/actions";
import type { CityOption } from "@/features/profile/data/queries";

export function CreateVenueForm({ cities }: { cities: CityOption[] }) {
  const [state, formAction] = useActionState(createVenue, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="venue-name">Nombre del complejo</Label>
          <Input
            id="venue-name"
            name="name"
            placeholder="Complejo La Bombonera"
            required
            minLength={2}
            maxLength={80}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="venue-phone">Teléfono (opcional)</Label>
          <Input
            id="venue-phone"
            name="phone"
            type="tel"
            placeholder="+54 9 11 5555 5555"
            maxLength={30}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="venue-address">Dirección</Label>
        <Input
          id="venue-address"
          name="address"
          placeholder="Av. Siempre Viva 742"
          required
          minLength={4}
          maxLength={160}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="venue-city">Ciudad</Label>
        <Select id="venue-city" name="cityId" required defaultValue="">
          <option value="" disabled>
            Elegí la ciudad
          </option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="venue-description">Descripción (opcional)</Label>
        <Textarea
          id="venue-description"
          name="description"
          maxLength={600}
          placeholder="Superficie, vestuarios, estacionamiento..."
        />
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Crear complejo" pendingLabel="Creando..." />
      <p className="text-xs text-muted">
        Se crea en borrador. Después cargás canchas, tarifas y lo publicás.
      </p>
    </form>
  );
}
