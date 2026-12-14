"use client";

import { useActionState, useEffect, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/core/forms/form-state";
import { createCourt } from "@/features/venues/actions";

const DAYS = [
  { value: "1", label: "Lunes" },
  { value: "2", label: "Martes" },
  { value: "3", label: "Miércoles" },
  { value: "4", label: "Jueves" },
  { value: "5", label: "Viernes" },
  { value: "6", label: "Sábado" },
  { value: "0", label: "Domingo" },
];

export function CreateCourtForm({
  venueId,
  onSuccess,
}: {
  venueId: string;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(createCourt, initialFormState);
  const [variableRateByHour, setVariableRateByHour] = useState(false);

  useEffect(() => {
    if (state.status === "success") {
      onSuccess?.();
    }
  }, [state.status, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="venueId" value={venueId} />
      <input type="hidden" name="sortOrder" value="0" />

      <div className="space-y-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
          Datos de la cancha
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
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

        <label className="flex items-center gap-2 text-sm text-foreground-secondary">
          <input
            type="checkbox"
            name="isCovered"
            className="size-4 accent-[var(--accent-primary)]"
          />
          Techada
        </label>
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
          Tarifa inicial
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-price-${venueId}`}>Precio por hora ($)</Label>
            <Input
              id={`court-price-${venueId}`}
              name="pricePerHour"
              type="number"
              min={0}
              step="100"
              placeholder="25000"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-rate-day-${venueId}`}>Aplica a</Label>
            <Select
              id={`court-rate-day-${venueId}`}
              name="rateWeekday"
              defaultValue=""
            >
              <option value="">Todos los días</option>
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground-secondary">
          <input
            type="checkbox"
            checked={variableRateByHour}
            onChange={(event) => setVariableRateByHour(event.target.checked)}
            className="size-4 accent-[var(--accent-primary)]"
          />
          Cobrar diferente según el horario
        </label>

        {variableRateByHour ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`court-rate-start-${venueId}`}>Desde</Label>
              <Input
                id={`court-rate-start-${venueId}`}
                name="rateStartsAt"
                type="time"
                defaultValue="09:00"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`court-rate-end-${venueId}`}>Hasta</Label>
              <Input
                id={`court-rate-end-${venueId}`}
                name="rateEndsAt"
                type="time"
                defaultValue="18:00"
                required
              />
            </div>
          </div>
        ) : (
          <>
            <input type="hidden" name="rateStartsAt" value="00:00" />
            <input type="hidden" name="rateEndsAt" value="24:00" />
          </>
        )}
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
          Horarios de apertura
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-avail-days-${venueId}`}>Días</Label>
            <Select
              id={`court-avail-days-${venueId}`}
              name="availabilityWeekday"
              defaultValue="all"
              required
            >
              <option value="all">Todos los días</option>
              <option value="weekdays">Lunes a Viernes</option>
              <option value="weekend">Fin de semana</option>
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-slot-${venueId}`}>Duración del turno</Label>
            <Select
              id={`court-slot-${venueId}`}
              name="slotMinutes"
              defaultValue="60"
              required
            >
              <option value="60">60 min (1 hora)</option>
              <option value="90">90 min</option>
              <option value="30">30 min</option>
              <option value="120">120 min (2 horas)</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-opens-${venueId}`}>Abre</Label>
            <Input
              id={`court-opens-${venueId}`}
              name="opensAt"
              type="time"
              defaultValue="09:00"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`court-closes-${venueId}`}>Cierra</Label>
            <Input
              id={`court-closes-${venueId}`}
              name="closesAt"
              type="time"
              defaultValue="23:00"
              required
            />
          </div>
        </div>
      </div>

      <FormAlert status={state.status} message={state.message} />

      <div className="flex justify-end border-t border-line pt-4">
        <SubmitButton label="Crear cancha" pendingLabel="Creando..." size="md" />
      </div>
    </form>
  );
}
