import { CreditCard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-5">
      <PageHeader title="Cobros" />

      {details.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Todavía no tenés complejo"
          description="Creá tu complejo desde la agenda para empezar a recibir reservas."
          action={
            <Link
              href="/panel"
              className="inline-flex h-9 items-center rounded-sm bg-accent px-4 text-xs font-semibold text-accent-contrast"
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
            <CardContent className="space-y-6">
              <VenueCommissionCard
                venue={venue}
                commissionPercent={commissionPercent}
              />
              <VenueMercadoPagoCard
                venueId={venue.id}
                mpConnected={venue.mpConnected}
                account={mpAccounts.get(venue.id) ?? null}
                oauthEnabled={oauthEnabled}
                commissionPercent={commissionPercent}
              />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
