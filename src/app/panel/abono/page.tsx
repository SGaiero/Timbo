import { CreditCard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { VenuePlansCard } from "@/features/billing/components/venue-plans-card";
import {
  getMercadoPagoConfig,
  isMercadoPagoConfigured,
} from "@/features/billing/mercadopago";
import { getSubscriptionPlans } from "@/features/billing/plans";
import { listVenuePayments } from "@/features/billing/queries";
import {
  reconcileMercadoPagoOrder,
  reconcileMercadoPagoPayment,
} from "@/features/billing/reconcile";
import {
  getVenueById,
  listMyVenues,
  type VenueDetail,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Abono del complejo" };

const PAYMENT_FEEDBACK: Record<
  string,
  { status: "success" | "error"; message: string }
> = {
  ok: {
    status: "success",
    message:
      "Pago aprobado en Mercado Pago. Tu abono ya quedó acreditado.",
  },
  pendiente: {
    status: "success",
    message:
      "Tu pago quedó pendiente en Mercado Pago. Apenas se acredite se suma el tiempo automáticamente.",
  },
  error: {
    status: "error",
    message: "No se pudo completar el pago en Mercado Pago. Probá nuevamente.",
  },
};

export default async function PanelAbonoPage({
  searchParams,
}: {
  searchParams: Promise<{
    pago?: string;
    order_id?: string;
    payment_id?: string;
    collection_id?: string;
  }>;
}) {
  const { pago, order_id, payment_id, collection_id } = await searchParams;

  if (pago === "ok") {
    if (order_id) {
      await reconcileMercadoPagoOrder(order_id);
    } else if (payment_id || collection_id) {
      await reconcileMercadoPagoPayment(payment_id ?? collection_id ?? "");
    }
  }

  const venues = await listMyVenues();
  const details = (
    await Promise.all(venues.map((venue) => getVenueById(venue.id)))
  ).filter((venue): venue is VenueDetail => venue !== null);

  const paymentsByVenue = await Promise.all(
    details.map((venue) => listVenuePayments(venue.id)),
  );

  const { priceArs } = getMercadoPagoConfig();
  const plans = getSubscriptionPlans(priceArs);
  const mpConfigured = isMercadoPagoConfigured();
  const paymentAlert = pago ? PAYMENT_FEEDBACK[pago] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Suscripción"
        title="Abono y planes"
        description="Elegí plan mensual, trimestral o anual para mantener tu complejo visible en Timbo."
      />

      {paymentAlert ? (
        <FormAlert status={paymentAlert.status} message={paymentAlert.message} />
      ) : null}

      {details.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Todavía no tenés complejo"
          description="Creá tu complejo desde la agenda para poder activar un plan."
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
            <CardContent>
              <VenuePlansCard
                venue={venue}
                plans={plans}
                payments={paymentsByVenue[index] ?? []}
                mpConfigured={mpConfigured}
              />
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
