import { ArrowUpRight, Plus, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { listCities } from "@/features/profile/data/queries";
import { CreateVenueForm } from "@/features/venues/components/create-venue-form";
import { VenueGalleryManager } from "@/features/venues/components/venue-gallery-manager";
import { VenueSettingsForm } from "@/features/venues/components/venue-settings-form";
import { listVenueGalleryUrls } from "@/features/venues/data/gallery";
import {
  getVenueById,
  listMyVenues,
  type VenueDetail,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Mi complejo · Configuración" };

export default async function PanelSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ mp?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const [venues, cities] = await Promise.all([listMyVenues(), listCities()]);
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);
  const galleryByVenue = new Map<string, string[]>(
    await Promise.all(
      details.map(
        async (venue) =>
          [venue.id, await listVenueGalleryUrls(venue.id)] as const,
      ),
    ),
  );

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title={details.length > 1 ? "Mis complejos" : "Configuración"}
      />

      {params.mp === "ok" ? (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success"
        >
          Mercado Pago conectado.
        </p>
      ) : params.mp === "error" ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          No pudimos vincular Mercado Pago
          {params.reason ? ` (${params.reason.replaceAll("_", " ")})` : ""}. Probá de nuevo.
        </p>
      ) : null}

      {details.length === 0 ? (
        <EmptyState
          icon={Settings}
          title="Todavía no tenés complejo"
          action={
            <Link
              href="/panel"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
            >
              Ir a Agenda
            </Link>
          }
        />
      ) : (
        <div className="space-y-10">
          {details.map((venue, index) => (
            <div
              key={venue.id}
              className={
                index > 0
                  ? "space-y-5 border-t border-line-strong pt-8"
                  : "space-y-5"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      {venue.name}
                    </h2>
                    <VenueStatusBadge status={venue.status} />
                  </div>
                  <p className="text-xs text-muted">{venue.address}</p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/panel/abono"
                    className="inline-flex h-7 items-center rounded-md border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-foreground"
                  >
                    Cobros
                  </Link>
                  {venue.status === "active" ? (
                    <Link
                      href={`/canchas/${venue.slug}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-foreground"
                    >
                      Publicación
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </div>

              <VenueSettingsForm venue={venue} />
              <VenueGalleryManager
                venueId={venue.id}
                venueName={venue.name}
                initialUrls={galleryByVenue.get(venue.id) ?? []}
              />
            </div>
          ))}

          <details className="border-t border-line pt-5">
            <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground">
              <Plus className="size-3.5" aria-hidden />
              Agregar otro complejo
            </summary>
            <div className="mt-4 rounded-lg border border-line bg-surface p-4">
              <CreateVenueForm cities={cities} />
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
