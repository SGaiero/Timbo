"use client";

import { Clock, DollarSign, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddAvailabilityForm } from "@/features/venues/components/add-availability-form";
import { AddRateForm } from "@/features/venues/components/add-rate-form";
import { ToggleCourtButton } from "@/features/venues/components/court-admin-buttons";
import { EditCourtForm } from "@/features/venues/components/edit-court-form";
import {
  EditableAvailabilityRow,
  EditableRateRow,
} from "@/features/venues/components/editable-court-rows";
import type { VenueCourt } from "@/features/venues/data/queries";

const surfaceLabels: Record<string, string> = {
  synthetic: "Sintético",
  natural: "Césped natural",
  hybrid: "Parquet",
  hard: "Cemento",
};

export function CourtAdminCard({ court }: { court: VenueCourt }) {
  const [editing, setEditing] = useState(false);
  const [addingRate, setAddingRate] = useState(court.rates.length === 0);
  const [addingSlot, setAddingSlot] = useState(
    court.availability.length === 0,
  );

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader className="m-0 border-b border-line px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">{court.name}</CardTitle>
            <FormatBadge format={court.format} />
            <span className="text-xs text-muted">
              {surfaceLabels[court.surface] ?? court.surface}
              {court.isCovered ? " · Techada" : ""}
            </span>
            <Badge tone={court.isActive ? "success" : "neutral"}>
              {court.isActive ? "Activa" : "Inactiva"}
            </Badge>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label="Editar cancha"
              title="Editar cancha"
              className="grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
            >
              <Pencil className="size-3.5" aria-hidden />
            </button>
          </div>
          <ToggleCourtButton courtId={court.id} active={court.isActive} />
        </div>
      </CardHeader>

      <CardContent className="gap-5 p-5">
        {editing ? (
          <div className="rounded-lg border border-line bg-surface-sunken/70 p-4">
            <EditCourtForm
              court={court}
              onSaved={() => setEditing(false)}
            />
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-line">
          <section className="flex flex-col lg:pr-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <DollarSign className="size-3.5" aria-hidden />
                Tarifas
              </p>
              {court.rates.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setAddingRate((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  {addingRate ? (
                    <>
                      <X className="size-3.5" aria-hidden />
                      Cerrar
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" aria-hidden />
                      Agregar
                    </>
                  )}
                </button>
              ) : null}
            </div>

            {court.rates.length > 0 ? (
              <ul className="divide-y divide-line rounded-md border border-line bg-surface-sunken/50 px-3">
                {court.rates.map((rate) => (
                  <EditableRateRow key={rate.id} rate={rate} />
                ))}
              </ul>
            ) : null}

            {addingRate || court.rates.length === 0 ? (
              <div
                className={
                  court.rates.length > 0
                    ? "mt-3 flex flex-1 flex-col border-t border-line pt-3"
                    : "flex flex-1 flex-col"
                }
              >
                <AddRateForm courtId={court.id} />
              </div>
            ) : null}
          </section>

          <section className="flex flex-col lg:pl-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <Clock className="size-3.5" aria-hidden />
                Horarios
              </p>
              {court.availability.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setAddingSlot((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  {addingSlot ? (
                    <>
                      <X className="size-3.5" aria-hidden />
                      Cerrar
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" aria-hidden />
                      Agregar
                    </>
                  )}
                </button>
              ) : null}
            </div>

            {court.availability.length > 0 ? (
              <ul className="divide-y divide-line rounded-md border border-line bg-surface-sunken/50 px-3">
                {court.availability.map((slot) => (
                  <EditableAvailabilityRow key={slot.id} slot={slot} />
                ))}
              </ul>
            ) : null}

            {addingSlot || court.availability.length === 0 ? (
              <div
                className={
                  court.availability.length > 0
                    ? "mt-3 flex flex-1 flex-col border-t border-line pt-3"
                    : "flex flex-1 flex-col"
                }
              >
                <AddAvailabilityForm courtId={court.id} />
              </div>
            ) : null}
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
