import { ArrowRight, Building2, CalendarCheck, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { listVenueBookings } from "@/features/bookings/data/queries";
import { listCities } from "@/features/profile/data/queries";
import { CreateVenueForm } from "@/features/venues/components/create-venue-form";
import { listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Panel del complejo" };

export default async function PanelPage() {
  const [venues, cities] = await Promise.all([listMyVenues(), listCities()]);
  const bookingLists = await Promise.all(
    venues.map(async (venue) => ({
      venueId: venue.id,
      bookings: await listVenueBookings(venue.id),
    })),
  );
  const pendingByVenue = new Map(
    bookingLists.map((entry) => [
      entry.venueId,
      entry.bookings.filter((booking) => booking.status === "pending").length,
    ]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Modo complejo"
        title="Tu agenda"
        description="Canchas, tarifas, disponibilidad y reservas en un solo lugar."
      />

      {venues.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Todavía no tenés complejo"
          description="Creá tu complejo, cargá las canchas y publicalo para empezar a recibir reservas."
        />
      ) : (
        <ul className="space-y-2">
          {venues.map((venue) => (
            <li key={venue.id}>
              <Card>
                <CardContent className="gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-base font-semibold tracking-tight">{venue.name}</p>
                      <p className="text-xs text-muted">{venue.address}</p>
                    </div>
                    <VenueStatusBadge status={venue.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Link
                      href="/panel/reservas"
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast"
                    >
                      <CalendarCheck className="size-3.5" aria-hidden />
                      {pendingByVenue.get(venue.id) ?? 0} pendientes
                    </Link>
                    <Link
                      href="/panel/canchas"
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
                    >
                      Canchas y tarifas
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                    <Link
                      href="/panel/configuracion"
                      className="inline-flex h-9 items-center rounded-sm border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
                    >
                      Configuración
                    </Link>
                    {venue.status === "active" ? (
                      <Link
                        href={`/canchas/${venue.slug}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2 text-xs font-medium text-accent hover:underline"
                      >
                        <ExternalLink className="size-3.5" aria-hidden />
                        Ver publicación
                      </Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-4 text-accent" aria-hidden />
            {venues.length === 0 ? "Crear mi complejo" : "Sumar otro complejo"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CreateVenueForm cities={cities} />
        </CardContent>
      </Card>

      {venues.length > 0 ? (
        <p className="text-xs text-muted">
          Para recibir reservas, el complejo debe estar en estado <strong>Publicado</strong>{" "}
          y tener al menos una cancha activa con tarifa y franja horaria.
        </p>
      ) : null}
    </div>
  );
}
