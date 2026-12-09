"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateVenueSettings } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueSettingsForm({ venue }: { venue: VenueDetail }) {
  const [state, formAction] = useActionState(updateVenueSettings, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="venueId" value={venue.id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`name-${venue.id}`}>Nombre</Label>
          <Input
            id={`name-${venue.id}`}
            name="name"
            defaultValue={venue.name}
            required
            minLength={2}
            maxLength={80}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`phone-${venue.id}`}>Teléfono</Label>
          <Input
            id={`phone-${venue.id}`}
            name="phone"
            type="tel"
            defaultValue={venue.phone ?? ""}
            maxLength={30}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`address-${venue.id}`}>Dirección</Label>
        <Input
          id={`address-${venue.id}`}
          name="address"
          defaultValue={venue.address}
          required
          minLength={4}
          maxLength={160}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`description-${venue.id}`}>Descripción</Label>
        <Input
          id={`description-${venue.id}`}
          name="description"
          defaultValue={venue.description ?? ""}
          maxLength={600}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`cancellation-${venue.id}`}>Cancelación sin cargo (horas)</Label>
          <Input
            id={`cancellation-${venue.id}`}
            name="cancellationHours"
            type="number"
            min={0}
            max={168}
            defaultValue={venue.cancellationHours}
            inputMode="numeric"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`status-${venue.id}`}>Estado</Label>
          <Select
            id={`status-${venue.id}`}
            name="status"
            defaultValue={venue.status}
          >
            <option value="draft">Borrador (no visible)</option>
            <option value="active">Publicado (recibe reservas)</option>
            <option value="suspended">Suspendido</option>
          </Select>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm text-foreground-secondary">
        <input
          type="checkbox"
          name="autoConfirm"
          defaultChecked={venue.autoConfirm}
          className="mt-0.5 size-4 accent-[var(--accent-primary)]"
        />
        <span>
          Confirmar reservas automáticamente
          <span className="block text-xs text-muted">
            Si está apagado, cada reserva queda pendiente 15 minutos hasta que la
            confirmes.
          </span>
        </span>
      </label>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton label="Guardar configuración" pendingLabel="Guardando..." />
    </form>
  );
}
