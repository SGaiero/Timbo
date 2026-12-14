import { ArrowUpRight, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Panel"
        title="Mi complejo"
        description="Administrá la información pública, las reglas de reserva y tus cobros online."
      />

      {params.mp === "ok" ? (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success"
        >
          ¡Mercado Pago conectado! Los pagos de las reservas online van directo a tu cuenta.
        </p>
      ) : params.mp === "error" ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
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
        <div className="space-y-6">
          {details.map((venue) => (
            <Card key={venue.id} className="overflow-hidden p-0 md:p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-sunken/50 px-5 py-4 md:px-6">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                      {venue.name}
                    </h2>
                    <VenueStatusBadge status={venue.status} />
                  </div>
                  <p className="truncate text-xs text-muted">{venue.address}</p>
                </div>

                {venue.status === "active" ? (
                  <Link
                    href={`/canchas/${venue.slug}`}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
                  >
                    Ver publicación
                    <ArrowUpRight className="size-3.5 text-muted" aria-hidden />
                  </Link>
                ) : null}
              </div>

              <CardContent className="space-y-8 p-5 md:p-6">
                <VenueMercadoPagoCard
                  venueId={venue.id}
                  mpConnected={venue.mpConnected}
                  account={mpAccounts.get(venue.id) ?? null}
                  oauthEnabled={oauthEnabled}
                  commissionPercent={commissionPercent}
                />
                <div className="border-t border-line pt-6">
                  <VenueSettingsForm venue={venue} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
