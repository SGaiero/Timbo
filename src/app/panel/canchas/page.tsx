import { Clock, DollarSign, Plus } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormatBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatARS } from "@/core/utils/format";
import { weekdayLabel } from "@/core/utils/datetime";
import { AddAvailabilityForm } from "@/features/venues/components/add-availability-form";
import { AddBlackoutForm } from "@/features/venues/components/add-blackout-form";
import { AddRateForm } from "@/features/venues/components/add-rate-form";
import { CreateCourtForm } from "@/features/venues/components/create-court-form";
import {
  DeleteAvailabilityButton,
  DeleteRateButton,
  ToggleCourtButton,
} from "@/features/venues/components/court-admin-buttons";
import { getVenueById, listMyVenues, type VenueDetail } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Canchas del complejo" };

const surfaceLabels: Record<string, string> = {
  synthetic: "Sintético",
  natural: "Natural",
  hybrid: "Híbrido",
  hard: "Duro",
};

export default async function PanelCourtsPage() {
  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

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
                              <li
                                key={rate.id}
                                className="flex items-center justify-between gap-2 py-1.5 text-xs"
                              >
                                <span className="text-muted">
                                  {weekdayLabel(rate.weekday)} · {rate.startsAt.slice(0, 5)}–
                                  {rate.endsAt.slice(0, 5)}
                                </span>
                                <span className="flex items-center gap-2">
                                  <span className="font-semibold text-foreground">
                                    {formatARS(rate.pricePerHour)}/h
                                  </span>
                                  <DeleteRateButton rateId={rate.id} />
                                </span>
                              </li>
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
                              <li
                                key={slot.id}
                                className="flex items-center justify-between gap-2 py-1.5 text-xs"
                              >
                                <span className="text-muted">
                                  {weekdayLabel(slot.weekday)} ·{" "}
                                  {slot.opensAt.slice(0, 5)}–{slot.closesAt.slice(0, 5)} ·{" "}
                                  {slot.slotMinutes} min
                                </span>
                                <DeleteAvailabilityButton availabilityId={slot.id} />
                              </li>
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
