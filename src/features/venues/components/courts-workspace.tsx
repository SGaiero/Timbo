"use client";

import { Building2, CalendarX2, Plus, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/core/utils/cn";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { RemoveBlackoutButton } from "@/features/bookings/components/remove-blackout-button";
import type { VenueBlackout } from "@/features/bookings/data/queries";
import { AddAvailabilityForm } from "@/features/venues/components/add-availability-form";
import { AddBlackoutForm } from "@/features/venues/components/add-blackout-form";
import { AddRateForm } from "@/features/venues/components/add-rate-form";
import { ToggleCourtButton } from "@/features/venues/components/court-admin-buttons";
import { CreateCourtForm } from "@/features/venues/components/create-court-form";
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

type DrawerTab = "datos" | "tarifas" | "horarios";

function summarizeRates(court: VenueCourt): string {
  if (court.rates.length === 0) return "Sin tarifa";
  const prices = court.rates.map((r) => r.pricePerHour);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? `${formatARS(min)}/h`
    : `${formatARS(min)}–${formatARS(max)}/h`;
}

function summarizeHours(court: VenueCourt): string {
  if (court.availability.length === 0) return "Sin horario";
  const opens = court.availability.map((a) => a.opensAt.slice(0, 5)).sort();
  const closes = court.availability.map((a) => a.closesAt.slice(0, 5)).sort();
  return `${opens[0]}–${closes[closes.length - 1]}`;
}

export function CourtsWorkspace({
  venueId,
  venueName,
  venueAddress,
  venueCoverUrl,
  showVenueTitle,
  courts,
  blackouts,
}: {
  venueId: string;
  venueName: string;
  venueAddress?: string | null;
  venueCoverUrl?: string | null;
  showVenueTitle: boolean;
  courts: VenueCourt[];
  blackouts: VenueBlackout[];
}) {
  const [selectedCourtId, setSelectedCourtId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("tarifas");
  const [creatingCourt, setCreatingCourt] = useState(false);
  const [viewingBlackouts, setViewingBlackouts] = useState(false);

  const selectedCourt =
    courts.find((court) => court.id === selectedCourtId) ?? null;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedCourtId(null);
        setCreatingCourt(false);
        setViewingBlackouts(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function openCourtDrawer(court: VenueCourt) {
    setCreatingCourt(false);
    setViewingBlackouts(false);
    setSelectedCourtId(court.id);
    if (court.rates.length === 0) {
      setDrawerTab("tarifas");
    } else if (court.availability.length === 0) {
      setDrawerTab("horarios");
    } else {
      setDrawerTab("datos");
    }
  }

  const anyDrawerOpen =
    Boolean(selectedCourt) || creatingCourt || viewingBlackouts;

  return (
    <section className="space-y-3.5 rounded-2xl border border-line bg-surface-sunken/35 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {venueCoverUrl ? (
            <div className="size-10 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={venueCoverUrl}
                alt={venueName}
                className="size-full object-cover"
              />
            </div>
          ) : (
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-accent">
              <Building2 className="size-4.5" aria-hidden />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {showVenueTitle ? (
                <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                  {venueName}
                </h2>
              ) : null}
              <Badge tone="neutral">
                {courts.length} {courts.length === 1 ? "cancha" : "canchas"}
              </Badge>
            </div>
            {venueAddress ? (
              <p className="truncate text-xs text-muted">{venueAddress}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {courts.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedCourtId(null);
                setCreatingCourt(false);
                setViewingBlackouts(true);
              }}
            >
              <CalendarX2 className="size-3.5" aria-hidden />
              Bloqueos{blackouts.length > 0 ? ` (${blackouts.length})` : ""}
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setSelectedCourtId(null);
              setViewingBlackouts(false);
              setCreatingCourt(true);
            }}
          >
            <Plus className="size-4" aria-hidden />
            Nueva cancha
          </Button>
        </div>
      </div>

      {courts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Todavía no cargaste ninguna cancha
          </p>
          <p className="mt-1 text-xs text-muted">
            Creá tu primera cancha para definir precios y horarios.
          </p>
          <Button
            type="button"
            size="sm"
            className="mt-4"
            onClick={() => setCreatingCourt(true)}
          >
            <Plus className="size-4" aria-hidden />
            Crear primera cancha
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Cancha</th>
                  <th className="px-4 py-3">Formato</th>
                  <th className="px-4 py-3">Superficie</th>
                  <th className="px-4 py-3">Tarifa</th>
                  <th className="px-4 py-3">Horarios</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {courts.map((court) => {
                  const missingRate = court.rates.length === 0;
                  const missingHours = court.availability.length === 0;

                  return (
                    <tr
                      key={court.id}
                      onClick={() => openCourtDrawer(court)}
                      className="cursor-pointer transition-colors hover:bg-surface-sunken/60"
                    >
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {court.name}
                        {court.isCovered ? (
                          <span className="ml-2 text-xs font-normal text-muted">
                            Techada
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <FormatBadge format={court.format} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        {surfaceLabels[court.surface] ?? court.surface}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-xs font-semibold tabular-nums",
                          missingRate ? "text-warning" : "text-foreground",
                        )}
                      >
                        {summarizeRates(court)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-xs tabular-nums",
                          missingHours ? "font-semibold text-warning" : "text-muted",
                        )}
                      >
                        {summarizeHours(court)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={court.isActive ? "success" : "neutral"}>
                          {court.isActive ? "Activa" : "Inactiva"}
                        </Badge>
                      </td>
                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openCourtDrawer(court)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-raised hover:text-foreground"
                        >
                          <SlidersHorizontal className="size-3.5" aria-hidden />
                          Configurar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {anyDrawerOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-[2px]">
          <div
            className="flex-1"
            onClick={() => {
              setSelectedCourtId(null);
              setCreatingCourt(false);
              setViewingBlackouts(false);
            }}
          />

          <aside className="flex h-full w-full max-w-lg flex-col border-l border-line bg-surface shadow-2xl">
            {selectedCourt ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold tracking-tight">
                        {selectedCourt.name}
                      </h3>
                      <FormatBadge format={selectedCourt.format} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {venueName} ·{" "}
                      {surfaceLabels[selectedCourt.surface] ?? selectedCourt.surface}
                      {selectedCourt.isCovered ? " · Techada" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ToggleCourtButton
                      courtId={selectedCourt.id}
                      active={selectedCourt.isActive}
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedCourtId(null)}
                      aria-label="Cerrar panel"
                      className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-sunken hover:text-foreground"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="border-b border-line px-6 py-3">
                  <div className="grid grid-cols-3 rounded-lg border border-line bg-surface-sunken p-1 text-xs font-semibold">
                    {(
                      [
                        { id: "datos", label: "Datos", warn: false },
                        {
                          id: "tarifas",
                          label: "Tarifas",
                          warn: selectedCourt.rates.length === 0,
                        },
                        {
                          id: "horarios",
                          label: "Horarios",
                          warn: selectedCourt.availability.length === 0,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDrawerTab(tab.id)}
                        className={cn(
                          "flex h-8 items-center justify-center gap-1.5 rounded-md transition-colors",
                          drawerTab === tab.id
                            ? "bg-surface text-foreground shadow-sm"
                            : "text-muted hover:text-foreground",
                        )}
                      >
                        {tab.label}
                        {tab.warn ? (
                          <span className="size-1.5 rounded-full bg-warning" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {drawerTab === "datos" ? (
                    <EditCourtForm court={selectedCourt} />
                  ) : null}

                  {drawerTab === "tarifas" ? (
                    <div className="space-y-5">
                      {selectedCourt.rates.length > 0 ? (
                        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-sunken/50 px-3">
                          {selectedCourt.rates.map((rate) => (
                            <EditableRateRow key={rate.id} rate={rate} />
                          ))}
                        </ul>
                      ) : null}
                      <div
                        className={
                          selectedCourt.rates.length > 0
                            ? "border-t border-line pt-4"
                            : ""
                        }
                      >
                        <AddRateForm courtId={selectedCourt.id} />
                      </div>
                    </div>
                  ) : null}

                  {drawerTab === "horarios" ? (
                    <div className="space-y-5">
                      {selectedCourt.availability.length > 0 ? (
                        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-sunken/50 px-3">
                          {selectedCourt.availability.map((slot) => (
                            <EditableAvailabilityRow
                              key={slot.id}
                              slot={slot}
                            />
                          ))}
                        </ul>
                      ) : null}
                      <div
                        className={
                          selectedCourt.availability.length > 0
                            ? "border-t border-line pt-4"
                            : ""
                        }
                      >
                        <AddAvailabilityForm courtId={selectedCourt.id} />
                      </div>
                    </div>
                  ) : null}
                </div>
              </>
            ) : creatingCourt ? (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
                  <h3 className="text-lg font-bold tracking-tight">
                    Nueva cancha
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCreatingCourt(false)}
                    aria-label="Cerrar panel"
                    className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-sunken hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  <CreateCourtForm
                    venueId={venueId}
                    onSuccess={() => setCreatingCourt(false)}
                  />
                </div>
              </>
            ) : viewingBlackouts ? (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">
                      Bloqueos horarios
                    </h3>
                    <p className="text-xs text-muted">
                      Feriados, mantenimiento o torneos (próximos 90 días)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingBlackouts(false)}
                    aria-label="Cerrar panel"
                    className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-sunken hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {blackouts.length > 0 ? (
                    <ul className="divide-y divide-line rounded-lg border border-line bg-surface-sunken/50 px-3">
                      {blackouts.map((blackout) => {
                        const court = courts.find(
                          (item) => item.id === blackout.courtId,
                        );
                        return (
                          <li
                            key={blackout.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground">
                                {court?.name ?? "Cancha"} ·{" "}
                                <span className="tabular-nums">
                                  {formatDateTime(blackout.startsAt)} →{" "}
                                  {formatDateTime(blackout.endsAt)}
                                </span>
                              </p>
                              <p className="truncate text-muted">
                                {blackout.reason ?? "Bloqueo manual"}
                              </p>
                            </div>
                            <RemoveBlackoutButton blackoutId={blackout.id} />
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted">
                      No hay bloqueos programados.
                    </p>
                  )}

                  <div className="border-t border-line pt-4">
                    <AddBlackoutForm
                      courts={courts.map((court) => ({
                        id: court.id,
                        name: court.name,
                      }))}
                    />
                  </div>
                </div>
              </>
            ) : null}
          </aside>
        </div>
      ) : null}
    </section>
  );
}
