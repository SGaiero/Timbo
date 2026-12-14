"use client";

import { Building2, Clock3 } from "lucide-react";
import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateVenueSettings } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueSettingsForm({ venue }: { venue: VenueDetail }) {
  const [state, formAction] = useActionState(updateVenueSettings, initialFormState);

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="venueId" value={venue.id} />

      <section className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-raised text-foreground-secondary">
            <Building2 className="size-4" aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Información pública
            </h3>
            <p className="text-xs text-muted">
              Datos visibles en tu publicación y confirmaciones de reserva.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`name-${venue.id}`}>Nombre del complejo</Label>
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
            <Label htmlFor={`phone-${venue.id}`}>Teléfono de contacto</Label>
            <Input
              id={`phone-${venue.id}`}
              name="phone"
              type="tel"
              defaultValue={venue.phone ?? ""}
              maxLength={30}
              placeholder="+54 9 11 5555 5555"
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
          <textarea
            id={`description-${venue.id}`}
            name="description"
            rows={3}
            defaultValue={venue.description ?? ""}
            maxLength={600}
            placeholder="Contale a los jugadores sobre el estacionamiento, vestuarios, bufet o tipo de césped..."
            className="w-full resize-y rounded-sm border border-line bg-surface-sunken px-3 py-2.5 text-sm text-foreground transition-colors placeholder:text-muted hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        </div>
      </section>

      <section className="space-y-4 border-t border-line pt-6">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-raised text-foreground-secondary">
            <Clock3 className="size-4" aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Reglas de reservas
            </h3>
            <p className="text-xs text-muted">
              Definí los plazos de cancelación y cómo se confirman los turnos.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[220px_1fr] sm:items-start">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`cancellation-${venue.id}`}>
              Cancelación sin cargo (hs)
            </Label>
            <Input
              id={`cancellation-${venue.id}`}
              name="cancellationHours"
              type="number"
              min={0}
              max={168}
              defaultValue={venue.cancellationHours}
              inputMode="numeric"
            />
            <p className="text-[11px] text-muted">
              Horas previas al turno para cancelar sin penalidad.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface-sunken/40 p-3.5 transition-colors hover:border-line-strong has-[:checked]:border-accent/40 has-[:checked]:bg-accent-soft/40">
            <input
              type="checkbox"
              name="autoConfirm"
              defaultChecked={venue.autoConfirm}
              className="mt-0.5 size-4 shrink-0 rounded accent-[var(--accent-primary)]"
            />
            <span className="space-y-0.5 text-sm">
              <span className="block font-medium text-foreground">
                Confirmar reservas automáticamente
              </span>
              <span className="block text-xs leading-relaxed text-muted">
                Si está apagado, cada reserva queda pendiente 15 minutos hasta que la
                confirmes manualmente.
              </span>
            </span>
          </label>
        </div>
      </section>

      <div className="space-y-3 border-t border-line pt-5">
        <FormAlert status={state.status} message={state.message} />
        <div className="flex justify-end">
          <SubmitButton label="Guardar configuración" pendingLabel="Guardando..." />
        </div>
      </div>
    </form>
  );
}
