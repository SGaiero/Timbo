"use client";

import { CreditCard, Eye, EyeOff, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { formatARS, formatDate } from "@/core/utils/format";
import { createVenueSubscriptionCheckout } from "@/features/billing/actions";
import type { VenuePaymentItem } from "@/features/billing/queries";
import { toggleVenuePublish } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueSubscriptionCard({
  venue,
  payments,
  priceArs,
  days,
  mpConfigured,
}: {
  venue: VenueDetail;
  payments: VenuePaymentItem[];
  priceArs: number;
  days: number;
  mpConfigured: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const now = Date.now();
  const activeUntilMs = venue.activeUntil ? new Date(venue.activeUntil).getTime() : 0;
  const hasActiveSubscription = activeUntilMs > now;
  const daysLeft = hasActiveSubscription
    ? Math.max(1, Math.ceil((activeUntilMs - now) / 86_400_000))
    : 0;

  function handleCheckout() {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await createVenueSubscriptionCheckout(venue.id);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      window.location.href = result.data.checkoutUrl;
    });
  }

  function handleTogglePublish() {
    setFeedback({ status: "idle", message: "" });
    const nextPublish = venue.status !== "active";
    startTransition(async () => {
      const result = await toggleVenuePublish(venue.id, nextPublish);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: nextPublish
          ? "Complejo publicado. Ya aparece en el catálogo."
          : "Complejo pasado a borrador.",
      });
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-line bg-surface-sunken/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {hasActiveSubscription ? (
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          ) : (
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          )}
          <div>
            <p className="text-sm font-semibold">
              {hasActiveSubscription
                ? `Abono vigente hasta el ${formatDate(venue.activeUntil!)}`
                : venue.activeUntil
                  ? `Abono vencido el ${formatDate(venue.activeUntil)}`
                  : "Sin abono mensual activo"}
            </p>
            <p className="text-xs text-muted">
              {hasActiveSubscription
                ? `Quedan ${daysLeft} ${daysLeft === 1 ? "día" : "días"}. Si vence, el complejo se suspende automáticamente hasta acreditar el próximo pago.`
                : "Para publicar el complejo en el catálogo y recibir reservas necesitás tener el abono mensual al día."}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={handleCheckout}
          disabled={isPending || !mpConfigured}
          size="sm"
        >
          <CreditCard className="size-4" aria-hidden />
          {hasActiveSubscription ? "Renovar" : "Pagar"} abono ({formatARS(priceArs)} /{" "}
          {days} días)
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleTogglePublish}
          disabled={
            isPending || (venue.status !== "active" && !hasActiveSubscription)
          }
        >
          {venue.status === "active" ? (
            <>
              <EyeOff className="size-4" aria-hidden />
              Pasar a borrador
            </>
          ) : (
            <>
              <Eye className="size-4" aria-hidden />
              Publicar complejo
            </>
          )}
        </Button>
      </div>

      {!mpConfigured ? (
        <p className="text-xs text-muted">
          Mercado Pago todavía no está configurado en el servidor (falta{" "}
          <code>MP_ACCESS_TOKEN</code>).
        </p>
      ) : null}

      <FormAlert status={feedback.status} message={feedback.message} />

      {payments.length > 0 ? (
        <div className="space-y-1.5 border-t border-line pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Últimos pagos acreditados
          </p>
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <span className="font-medium">
                  {formatDate(payment.createdAt)} ·{" "}
                  {payment.provider === "mercadopago" ? "Mercado Pago" : "Manual"}
                </span>
                <span className="text-muted">
                  +{payment.daysGranted} días
                  {payment.periodEnd ? ` (hasta ${formatDate(payment.periodEnd)})` : ""}
                </span>
                <span className="font-semibold tabular-nums">
                  {payment.amount > 0 ? formatARS(payment.amount) : "Bonificado"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
