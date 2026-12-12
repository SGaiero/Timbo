"use client";

import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { addVenueStaff, removeVenueStaff } from "@/features/venues/actions";

export function AddVenueStaffForm({ venueId }: { venueId: string }) {
  const [state, action] = useActionState(addVenueStaff, initialFormState);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="venueId" value={venueId} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`staff-email-${venueId}`}>Email de la persona</Label>
          <Input
            id={`staff-email-${venueId}`}
            name="email"
            type="email"
            required
            placeholder="encargado@ejemplo.com"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`staff-role-${venueId}`}>Rol</Label>
          <Select id={`staff-role-${venueId}`} name="role" defaultValue="manager">
            <option value="manager">Manager</option>
            <option value="owner">Dueño</option>
          </Select>
        </div>
      </div>

      <FormAlert status={state.status} message={state.message} />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted">
          La persona tiene que tener cuenta creada en Timbo.
        </p>
        <SubmitButton label="Agregar al equipo" pendingLabel="Sumando..." />
      </div>
    </form>
  );
}

export function RemoveVenueStaffButton({
  venueId,
  profileId,
  fullName,
}: {
  venueId: string;
  profileId: string;
  fullName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleRemove() {
    if (!window.confirm(`¿Quitar acceso al complejo a ${fullName}?`)) return;
    setPending(true);
    setError("");

    const result = await removeVenueStaff(venueId, profileId);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleRemove}
        disabled={pending}
        className="inline-flex h-8 items-center gap-1 rounded-sm border border-line px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Trash2 className="size-3.5" aria-hidden />
        )}
        Quitar
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
