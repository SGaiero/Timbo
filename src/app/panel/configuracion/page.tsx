import { Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { VenueSettingsForm } from "@/features/venues/components/venue-settings-form";
import { getVenueById, listMyVenues, type VenueDetail } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Configuración del complejo" };

export default async function PanelSettingsPage() {
  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Mi complejo"
        description="Datos de contacto, política de cancelación y publicación."
      />

      {details.length === 0 ? (
        <EmptyState
          icon={Settings}
          title="Todavía no tenés complejo"
          description="Creá el complejo desde la agenda para configurarlo acá."
          action={
            <Link
              href="/panel"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Ir a la agenda
            </Link>
          }
        />
      ) : (
        details.map((venue) => (
          <Card key={venue.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{venue.name}</CardTitle>
                <div className="flex items-center gap-2">
                  <VenueStatusBadge status={venue.status} />
                  {venue.status === "active" ? (
                    <Link
                      href={`/canchas/${venue.slug}`}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Ver publicación
                    </Link>
                  ) : null}
                </div>
              </div>
              <p className="text-xs text-muted">
                {venue.address}
                {venue.cityName ? ` · ${venue.cityName}` : ""}
              </p>
            </CardHeader>
            <CardContent>
              <VenueSettingsForm venue={venue} />
            </CardContent>
          </Card>
        ))
      )}

      <div className="rounded-md border border-line bg-surface px-4 py-3 text-xs text-muted">
        <p className="font-semibold text-foreground-secondary">Cómo publicar</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
          <li>Cargá al menos una cancha con tarifa por hora.</li>
          <li>Cargá la grilla semanal de cada cancha.</li>
          <li>Cambiá el estado del complejo a «Publicado».</li>
        </ol>
      </div>
    </div>
  );
}
