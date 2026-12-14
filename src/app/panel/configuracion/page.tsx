import { ArrowUpRight, Plus, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  getBookingCommissionPercent,
  isMercadoPagoOAuthConfigured,
} from "@/features/billing/booking-mercadopago";
import { listCities } from "@/features/profile/data/queries";
import { CreateVenueForm } from "@/features/venues/components/create-venue-form";
import { VenueMercadoPagoCard } from "@/features/venues/components/venue-mercadopago-card";
import { VenueSettingsForm } from "@/features/venues/components/venue-settings-form";
import {
  getVenueById,
  getVenueMercadoPagoAccount,
  listMyVenues,
  type VenueDetail,
  type VenueMercadoPagoInfo,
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

  const mpAccounts = new Map<string, VenueMercadoPagoInfo | null>(
    await Promise.all(
      details.map(
        async (venue) =>
          [venue.id, await getVenueMercadoPagoAccount(venue.id)] as const,
      ),
    ),
  );
  const oauthEnabled = isMercadoPagoOAuthConfigured();
  const commissionPercent = getBookingCommissionPercent();

  return (
    <div className="space-y-8">
      <PageHeader
        title={details.length > 1 ? "Mis complejos" : "Mi complejo"}
        description="Administrá la información pública, las reglas de reserva y tus cobros online."
      />

      {params.mp === "ok" ? (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success"
        >
          ¡Mercado Pago conectado! Los pagos de las reservas online van directo a tu cuenta.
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
          description="Creá el complejo desde la agenda."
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
        <div className="space-y-12">
          {details.map((venue, index) => (
            <div
              key={venue.id}
              className={
                index > 0
                  ? "space-y-8 border-t border-line-strong pt-10"
                  : "space-y-8"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      {venue.name}
                    </h2>
                    <VenueStatusBadge status={venue.status} />
                  </div>
                  <p className="text-xs text-muted">{venue.address}</p>
                </div>

                {venue.status === "active" ? (
                  <Link
                    href={`/canchas/${venue.slug}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:border-line-strong hover:text-foreground"
                  >
                    Ver publicación
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>

              <div className="border-t border-line pt-7">
                <VenueMercadoPagoCard
                  venueId={venue.id}
                  mpConnected={venue.mpConnected}
                  account={mpAccounts.get(venue.id) ?? null}
                  oauthEnabled={oauthEnabled}
                  commissionPercent={commissionPercent}
                />
              </div>

              <div className="border-t border-line pt-7">
                <VenueSettingsForm venue={venue} />
              </div>
            </div>
          ))}

          <details className="border-t border-line pt-6">
            <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground">
              <Plus className="size-3.5" aria-hidden />
              Agregar otro complejo
            </summary>
            <div className="mt-4 max-w-xl rounded-lg border border-line bg-surface p-4">
              <CreateVenueForm cities={cities} />
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
