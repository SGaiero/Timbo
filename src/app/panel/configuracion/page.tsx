import { Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { VenueSubscriptionCard } from "@/features/billing/components/venue-subscription-card";
import {
  getMercadoPagoConfig,
  isMercadoPagoConfigured,
} from "@/features/billing/mercadopago";
import { listVenuePayments } from "@/features/billing/queries";
import { VenueSettingsForm } from "@/features/venues/components/venue-settings-form";
import {
  getVenueById,
  listMyVenues,
  type VenueDetail,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Configuración del complejo" };

const PAYMENT_FEEDBACK: Record<
  string,
  { status: "success" | "error"; message: string }
> = {
  ok: {
    status: "success",
    message:
      "Pago aprobado en Mercado Pago. En unos segundos se acredita el abono y se habilita el complejo.",
  },
  pendiente: {
    status: "success",
    message:
      "Tu pago quedó pendiente en Mercado Pago. Apenas se acredite se habilita el abono automáticamente.",
  },
  error: {
    status: "error",
    message: "No se pudo completar el pago en Mercado Pago. Probá nuevamente.",
  },
};

export default async function PanelSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ pago?: string }>;
}) {
  const [{ pago }, venues] = await Promise.all([searchParams, listMyVenues()]);
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  const paymentsByVenue = await Promise.all(
    details.map((venue) => listVenuePayments(venue.id)),
  );

  const { priceArs, days } = getMercadoPagoConfig();
  const mpConfigured = isMercadoPagoConfigured();
  const paymentAlert = pago ? PAYMENT_FEEDBACK[pago] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Mi complejo"
        description="Abono mensual, datos de contacto, cancelación y publicación."
      />

      {paymentAlert ? (
        <FormAlert status={paymentAlert.status} message={paymentAlert.message} />
      ) : null}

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
        details.map((venue, index) => (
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
              <VenueSubscriptionCard
                venue={venue}
                payments={paymentsByVenue[index] ?? []}
                priceArs={priceArs}
                days={days}
                mpConfigured={mpConfigured}
              />
              <VenueSettingsForm venue={venue} />
            </CardContent>
          </Card>
        ))
      )}

      <div className="rounded-md border border-line bg-surface px-4 py-3 text-xs text-muted">
        <p className="font-semibold text-foreground-secondary">Cómo publicar</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4">
          <li>Cargá al menos una cancha con tarifa por hora y grilla semanal.</li>
          <li>Activá el abono mensual con Mercado Pago.</li>
          <li>Tocá «Publicar complejo» para aparecer en el catálogo.</li>
        </ol>
      </div>
    </div>
  );
}
