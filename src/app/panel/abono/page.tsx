import { ArrowUpRight, CreditCard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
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

export const metadata: Metadata = { title: "Cobros" };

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
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Cobros" />

      {details.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Todavía no tenés complejo"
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
        <div className="space-y-8">
          {details.map((venue, index) => (
            <div
              key={venue.id}
              className={
                index > 0
                  ? "space-y-3 border-t border-line-strong pt-6"
                  : "space-y-3"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    {venue.name}
                  </h2>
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
                    Publicación
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>

              <VenueMercadoPagoCard
                venueId={venue.id}
                mpConnected={venue.mpConnected}
                account={mpAccounts.get(venue.id) ?? null}
                oauthEnabled={oauthEnabled}
              />

              <VenueCommissionCard
                venue={venue}
                commissionPercent={commissionPercent}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
