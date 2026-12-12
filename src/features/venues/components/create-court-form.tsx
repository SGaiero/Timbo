"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createCourt } from "@/features/venues/actions";

export function CreateCourtForm({ venueId }: { venueId: string }) {
  const [state, formAction] = useActionState(createCourt, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="venueId" value={venueId} />
      <input type="hidden" name="sortOrder" value="0" />

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={`court-name-${venueId}`}>Nombre</Label>
          <Input
            id={`court-name-${venueId}`}
            name="name"
            placeholder="Cancha 1"
            required
            minLength={2}
            maxLength={40}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`court-format-${venueId}`}>Formato</Label>
          <Select
            id={`court-format-${venueId}`}
            name="format"
            defaultValue="f5"
            required
          >
            <option value="f5">Fútbol 5</option>
            <option value="f7">Fútbol 7</option>
            <option value="f8">Fútbol 8</option>
            <option value="f11">Fútbol 11</option>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`court-surface-${venueId}`}>Superficie</Label>
          <Select
            id={`court-surface-${venueId}`}
            name="surface"
            defaultValue="synthetic"
            required
          >
            <option value="synthetic">Sintético</option>
            <option value="natural">Césped natural</option>
            <option value="hybrid">Parquet</option>
            <option value="hard">Cemento</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-foreground-secondary">
          <input
            type="checkbox"
            name="isCovered"
            className="size-4 accent-[var(--accent-primary)]"
          />
          Techada
        </label>

        <SubmitButton label="Crear cancha" pendingLabel="Creando..." size="sm" />
      </div>

      <FormAlert status={state.status} message={state.message} />
    </form>
  );
}
