"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateVenueSettings } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueSettingsForm({ venue }: { venue: VenueDetail }) {
  const [state, formAction] = useActionState(updateVenueSettings, initialFormState);

  return (
    <form action={formAction} className="space-y-10">
      <input type="hidden" name="venueId" value={venue.id} />

      <section className="grid gap-6 md:grid-cols-[240px_1fr] md:gap-12">
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
            Información pública
          </h3>
          <p className="text-xs leading-relaxed text-muted">
            Datos visibles en tu publicación y en las confirmaciones de reserva.
          </p>
        </div>

        <div className="max-w-xl space-y-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`cover-${venue.id}`}>Foto de portada</Label>
            {venue.coverUrl ? (
              <div className="overflow-hidden rounded-lg border border-line bg-surface-sunken">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={venue.coverUrl}
                  alt={`Portada de ${venue.name}`}
                  className="h-36 w-full object-cover"
                />
              </div>
            ) : null}
            <Input
              id={`cover-${venue.id}`}
              name="cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="file:mr-3 file:rounded-md file:border-0 file:bg-surface-sunken file:px-3 file:py-1 file:text-xs file:font-semibold file:text-foreground"
            />
            <p className="text-[11px] text-muted">
              JPG, PNG o WebP hasta 4 MB. Se muestra en el catálogo y en la página del complejo.
            </p>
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
            <Textarea
              id={`description-${venue.id}`}
              name="description"
              rows={3}
              defaultValue={venue.description ?? ""}
              maxLength={600}
              placeholder="Estacionamiento, vestuarios, bufet o tipo de césped..."
            />
          </div>
        </div>
      </section>

      <section className="grid gap-6 border-t border-line pt-10 md:grid-cols-[240px_1fr] md:gap-12">
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
            Reglas de reservas
          </h3>
          <p className="text-xs leading-relaxed text-muted">
            Definí la seña online, los plazos de cancelación y cómo se confirman los turnos.
          </p>
        </div>

        <div className="max-w-xl space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`deposit-${venue.id}`}>
                Cobro online por Mercado Pago
              </Label>
              <Select
                id={`deposit-${venue.id}`}
                name="depositPercent"
                defaultValue={String(venue.depositPercent ?? 100)}
              >
                <option value="100">100% (pago total)</option>
                <option value="50">50% (seña)</option>
                <option value="30">30% (seña)</option>
                <option value="20">20% (seña)</option>
              </Select>
              <p className="text-[11px] text-muted">
                Si elegís seña, el jugador abona el resto en la cancha.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`cancellation-${venue.id}`}>
                Cancelación sin cargo (horas)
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
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="autoConfirm"
              defaultChecked={venue.autoConfirm}
              className="mt-1 size-4 shrink-0 rounded accent-[var(--accent-primary)]"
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

          <div className="space-y-3 pt-2">
            <FormAlert status={state.status} message={state.message} />
            <div>
              <SubmitButton label="Guardar configuración" pendingLabel="Guardando..." />
            </div>
          </div>
        </div>
      </section>
    </form>
  );
}
