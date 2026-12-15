"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { updateCourt } from "@/features/venues/actions";
import type { VenueCourt } from "@/features/venues/data/queries";

export function EditCourtForm({
  court,
  onSaved,
}: {
  court: VenueCourt;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(updateCourt, initialFormState);

  useEffect(() => {
    if (state.status === "success") {
      onSaved?.();
      router.refresh();
    }
  }, [state.status, onSaved, router]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="courtId" value={court.id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`edit-court-name-${court.id}`}>Nombre</Label>
          <Input
            id={`edit-court-name-${court.id}`}
            name="name"
            defaultValue={court.name}
            required
            minLength={2}
            maxLength={40}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`edit-court-format-${court.id}`}>Formato</Label>
          <Select
            id={`edit-court-format-${court.id}`}
            name="format"
            defaultValue={court.format}
            required
          >
            <option value="f5">Fútbol 5</option>
            <option value="f7">Fútbol 7</option>
            <option value="f8">Fútbol 8</option>
            <option value="f11">Fútbol 11</option>
          </Select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`edit-court-surface-${court.id}`}>Superficie</Label>
          <Select
            id={`edit-court-surface-${court.id}`}
            name="surface"
            defaultValue={court.surface}
            required
          >
            <option value="synthetic">Sintético</option>
            <option value="natural">Césped natural</option>
            <option value="hybrid">Parquet</option>
            <option value="hard">Cemento</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`edit-court-order-${court.id}`}>Orden</Label>
          <Input
            id={`edit-court-order-${court.id}`}
            name="sortOrder"
            type="number"
            min={0}
            max={99}
            defaultValue={court.sortOrder}
            inputMode="numeric"
          />
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm text-foreground-secondary">
          <input
            type="checkbox"
            name="isCovered"
            defaultChecked={court.isCovered}
            className="size-4 accent-[var(--accent-primary)]"
          />
          Techada
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`edit-court-photo-${court.id}`}>Foto de la cancha</Label>
        {court.photoUrl ? (
          <div className="overflow-hidden rounded-lg border border-line bg-surface-sunken">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={court.photoUrl}
              alt={court.name}
              className="h-28 w-full object-cover"
            />
          </div>
        ) : null}
        <Input
          id={`edit-court-photo-${court.id}`}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="file:mr-3 file:rounded-md file:border-0 file:bg-surface-sunken file:px-3 file:py-1 file:text-xs file:font-semibold file:text-foreground"
        />
        <p className="text-[11px] text-muted">JPG, PNG o WebP hasta 4 MB.</p>
      </div>

      <FormAlert status={state.status} message={state.message} />
      <SubmitButton
        label="Guardar cambios"
        pendingLabel="Guardando..."
        size="sm"
        variant="secondary"
      />
    </form>
  );
}
