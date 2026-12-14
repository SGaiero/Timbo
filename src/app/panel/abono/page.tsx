import { ArrowUpRight, CreditCard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  getBookingCommissionPercent,
  isMercadoPagoOAuthConfigured,
} from "@/features/billing/booking-mercadopago";
import { VenueCommissionCard } from "@/features/venues/components/venue-commission-card";
import { VenueMercadoPagoCard } from "@/features/venues/components/venue-mercadopago-card";
import {
  getVenueById,
  getVenueMercadoPagoAccount,
  listMyVenues,
  type VenueDetail,
  type VenueMercadoPagoInfo,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Cobros y comisión" };

export default async function PanelAbonoPage() {
  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  const mpAccountsList = await Promise.all(
    details.map(
      async (venue) =>
        [venue.id, await getVenueMercadoPagoAccount(venue.id)] as const,
    ),
  );
  const mpAccounts = new Map<string, VenueMercadoPagoInfo | null>(mpAccountsList);

  const oauthEnabled = isMercadoPagoOAuthConfigured();
  const commissionPercent = getBookingCommissionPercent();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Cobros"
        description="Publicá tu complejo gratis y cobrá las reservas online con comisión por turno."
      />

      {details.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Todavía no tenés complejo"
          description="Creá tu complejo desde la agenda para empezar a recibir reservas."
          action={
            <Link
              href="/panel"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
            >
              Ir a la agenda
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
                  ? "space-y-7 border-t border-line-strong pt-10"
                  : "space-y-7"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-foreground">
                      {venue.name}
                    </h2>
                    <VenueStatusBadge status={venue.status} />
                  </div>
                  <p className="text-xs text-muted">
                    {venue.address}
                    {venue.cityName ? ` · ${venue.cityName}` : ""}
                  </p>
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

              <VenueCommissionCard
                venue={venue}
                commissionPercent={commissionPercent}
              />

              <div className="border-t border-line pt-7">
                <VenueMercadoPagoCard
                  venueId={venue.id}
                  mpConnected={venue.mpConnected}
                  account={mpAccounts.get(venue.id) ?? null}
                  oauthEnabled={oauthEnabled}
                  commissionPercent={commissionPercent}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
