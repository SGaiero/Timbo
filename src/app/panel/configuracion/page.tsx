import { Settings } from "lucide-react";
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
  const venues = await listMyVenues();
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
    <div className="space-y-6">
      <PageHeader eyebrow="Panel" title="Mi complejo" />

      {params.mp === "ok" ? (
        <p
          role="status"
          className="rounded-md border border-success/30 bg-success-soft px-4 py-3 text-sm text-success"
        >
          ¡Mercado Pago conectado! Los pagos de las reservas online van directo a tu cuenta.
        </p>
      ) : params.mp === "error" ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          No pudimos vincular Mercado Pago
          {params.reason ? ` (${params.reason.replaceAll("_", " ")})` : ""}. Probá de nuevo o pegá tu Access Token.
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
              className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Ir a Agenda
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
            </CardHeader>
            <CardContent className="space-y-6">
              <VenueMercadoPagoCard
                venueId={venue.id}
                mpConnected={venue.mpConnected}
                account={mpAccounts.get(venue.id) ?? null}
                oauthEnabled={oauthEnabled}
                commissionPercent={commissionPercent}
              />
              <VenueSettingsForm venue={venue} />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
