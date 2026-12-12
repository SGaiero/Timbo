import { CalendarX2, Clock, DollarSign, Plus } from "lucide-react";
import type { Metadata } from "next";
import { FormatBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatDateTime } from "@/core/utils/format";
import { argentinaLocalToIso, todayInArgentina } from "@/core/utils/datetime";
import { RemoveBlackoutButton } from "@/features/bookings/components/remove-blackout-button";
import {
  listVenueBlackoutsBetween,
  type VenueBlackout,
} from "@/features/bookings/data/queries";
import { AddAvailabilityForm } from "@/features/venues/components/add-availability-form";
import { AddBlackoutForm } from "@/features/venues/components/add-blackout-form";
import { AddRateForm } from "@/features/venues/components/add-rate-form";
import { CreateCourtForm } from "@/features/venues/components/create-court-form";
import { ToggleCourtButton } from "@/features/venues/components/court-admin-buttons";
import { EditCourtForm } from "@/features/venues/components/edit-court-form";
import {
  EditableAvailabilityRow,
  EditableRateRow,
} from "@/features/venues/components/editable-court-rows";
import { getVenueById, listMyVenues, type VenueDetail } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Canchas del complejo" };

const surfaceLabels: Record<string, string> = {
  synthetic: "Sintético",
  natural: "Natural",
  hybrid: "Híbrido",
  hard: "Duro",
};

function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

export default async function PanelCourtsPage() {
  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  const today = todayInArgentina();
  const fromIso = argentinaLocalToIso(`${today}T00:00`)!;
  const toIso = argentinaLocalToIso(`${addDays(today, 90)}T00:00`)!;
  const blackoutsByVenue = new Map<string, VenueBlackout[]>(
    await Promise.all(
      details.map(
        async (venue) =>
          [
            venue.id,
            await listVenueBlackoutsBetween(venue.id, fromIso, toIso),
          ] as const,
      ),
    ),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Canchas y tarifas"
        description="Cargá la grilla semanal y el precio por hora de cada cancha."
      />

      {details.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="Primero creá tu complejo"
          description="Desde la agenda podés dar de alta el complejo y después cargar canchas."
        />
      ) : (
        details.map((venue) => (
          <section key={venue.id} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight">{venue.name}</h2>
              <VenueStatusBadge status={venue.status} />
            </div>

            {venue.courts.length === 0 ? (
              <p className="rounded-md border border-dashed border-line px-4 py-5 text-sm text-muted">
                Todavía no hay canchas. Agregá la primera abajo.
              </p>
            ) : (
              <div className="space-y-3">
                {venue.courts.map((court) => (
                  <Card key={court.id}>
                    <CardHeader className="mb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle>{court.name}</CardTitle>
                          <FormatBadge format={court.format} />
                          <span className="text-xs text-muted">
                            {surfaceLabels[court.surface] ?? court.surface}
                            {court.isCovered ? " · Techada" : ""}
                          </span>
                          <Badge tone={court.isActive ? "success" : "neutral"}>
                            {court.isActive ? "Activa" : "Inactiva"}
                          </Badge>
                        </div>
                        <ToggleCourtButton courtId={court.id} active={court.isActive} />
                      </div>
                    </CardHeader>

                    <CardContent className="gap-4">
                      <details className="text-xs">
                        <summary className="cursor-pointer font-medium text-accent">
                          Editar cancha
                        </summary>
                        <div className="mt-2 rounded-sm border border-line bg-surface-sunken p-3">
                          <EditCourtForm court={court} />
                        </div>
                      </details>

                      <div>
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                          <DollarSign className="size-3.5" aria-hidden />
                          Tarifas
                        </p>
                        {court.rates.length === 0 ? (
                          <p className="text-sm text-warning">
                            Sin tarifas: no se puede reservar. Agregá al menos una base.
                          </p>
                        ) : (
                          <ul className="divide-y divide-line rounded-sm bg-surface-sunken px-2.5">
                            {court.rates.map((rate) => (
                              <EditableRateRow key={rate.id} rate={rate} />
                            ))}
                          </ul>
                        )}
                        <details className="mt-2 text-xs">
                          <summary className="cursor-pointer font-medium text-accent">
                            Agregar tarifa
                          </summary>
                          <div className="mt-2">
                            <AddRateForm courtId={court.id} />
                          </div>
                        </details>
                      </div>

                      <div>
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                          <Clock className="size-3.5" aria-hidden />
                          Grilla semanal
                        </p>
                        {court.availability.length === 0 ? (
                          <p className="text-sm text-warning">
                            Sin franjas: la cancha no muestra horarios disponibles.
                          </p>
                        ) : (
                          <ul className="divide-y divide-line rounded-sm bg-surface-sunken px-2.5">
                            {court.availability.map((slot) => (
                              <EditableAvailabilityRow key={slot.id} slot={slot} />
                            ))}
                          </ul>
                        )}
                        <details className="mt-2 text-xs">
                          <summary className="cursor-pointer font-medium text-accent">
                            Agregar franja
                          </summary>
                          <div className="mt-2">
                            <AddAvailabilityForm courtId={court.id} />
                          </div>
                        </details>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Plus className="size-4 text-accent" aria-hidden />
                  Agregar cancha
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CreateCourtForm venueId={venue.id} />
              </CardContent>
            </Card>

            {(() => {
              const venueBlackouts = blackoutsByVenue.get(venue.id) ?? [];
              if (venue.courts.length === 0) return null;
              return (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <CalendarX2 className="size-4 text-accent" aria-hidden />
                      Bloqueos programados
                      <span className="text-xs font-normal text-muted">
                        próximos 90 días
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {venueBlackouts.length === 0 ? (
                      <p className="text-sm text-muted">
                        No hay horarios bloqueados en los próximos 90 días.
                      </p>
                    ) : (
                      <ul className="divide-y divide-line rounded-sm bg-surface-sunken px-2.5">
                        {venueBlackouts.map((blackout) => {
                          const court = venue.courts.find(
                            (item) => item.id === blackout.courtId,
                          );
                          return (
                            <li
                              key={blackout.id}
                              className="flex items-center justify-between gap-3 py-2 text-xs"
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
                    )}
                  </CardContent>
                </Card>
              );
            })()}

            {venue.courts.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Bloquear un horario</CardTitle>
                </CardHeader>
                <CardContent>
                  <AddBlackoutForm
                    courts={venue.courts.map((court) => ({
                      id: court.id,
                      name: court.name,
                    }))}
                  />
                </CardContent>
              </Card>
            ) : null}
          </section>
        ))
      )}
    </div>
  );
}
