"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { ImagePicker } from "@/components/ui/image-picker";
import { Input, Label } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateVenueSettings } from "@/features/venues/actions";
import { VenueGalleryManager } from "@/features/venues/components/venue-gallery-manager";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueSettingsForm({
  venue,
  galleryUrls = [],
}: {
  venue: VenueDetail;
  galleryUrls?: string[];
}) {
  const [state, formAction] = useActionState(updateVenueSettings, initialFormState);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="venueId" value={venue.id} />

      <section className="space-y-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Información pública
        </h3>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`cover-${venue.id}`}>Portada</Label>
          <ImagePicker
            id={`cover-${venue.id}`}
            name="coverUrl"
            venueId={venue.id}
            currentUrl={venue.coverUrl}
            alt={`Portada de ${venue.name}`}
            aspect="cover"
            emptyLabel="Elegir foto de portada"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
            placeholder="Estacionamiento, vestuarios, bufet, tipo de césped..."
          />
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Reservas
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`deposit-${venue.id}`}>Seña online</Label>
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
          </div>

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
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium text-foreground">
          <input
            type="checkbox"
            name="autoConfirm"
            defaultChecked={venue.autoConfirm}
            className="size-4 shrink-0 rounded accent-[var(--accent-primary)]"
          />
          Confirmar reservas automáticamente
        </label>
      </section>

      <VenueGalleryManager
        venueId={venue.id}
        venueName={venue.name}
        initialUrls={galleryUrls}
      />

      <div className="space-y-3 pt-1">
        <FormAlert status={state.status} message={state.message} />
        <SubmitButton label="Guardar cambios" pendingLabel="Guardando..." />
      </div>
    </form>
  );
}
