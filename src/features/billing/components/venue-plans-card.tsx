"use client";

import {
  Check,
  CreditCard,
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { cn } from "@/core/utils/cn";
import { formatARS, formatDate } from "@/core/utils/format";
import { createVenueSubscriptionCheckout } from "@/features/billing/actions";
import type {
  SubscriptionPlan,
  SubscriptionPlanId,
} from "@/features/billing/plans";
import type { VenuePaymentItem } from "@/features/billing/queries";
import { toggleVenuePublish } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenuePlansCard({
  venue,
  plans,
  payments,
  mpConfigured,
}: {
  venue: VenueDetail;
  plans: SubscriptionPlan[];
  payments: VenuePaymentItem[];
  mpConfigured: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const now = Date.now();
  const activeUntilMs = venue.activeUntil
    ? new Date(venue.activeUntil).getTime()
    : 0;
  const hasActiveSubscription = activeUntilMs > now;
  const daysLeft = hasActiveSubscription
    ? Math.max(1, Math.ceil((activeUntilMs - now) / 86_400_000))
    : 0;

  function handleCheckout(planId: SubscriptionPlanId) {
    setFeedback({ status: "idle", message: "" });
    setSelectedPlan(planId);
    startTransition(async () => {
      const result = await createVenueSubscriptionCheckout(venue.id, planId);
      if (!result.ok) {
        setSelectedPlan(null);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-sunken/50 p-4">
        <div className="flex items-start gap-2.5">
          {hasActiveSubscription ? (
            <ShieldCheck
              className="mt-0.5 size-5 shrink-0 text-accent"
              aria-hidden
            />
          ) : (
            <ShieldAlert
              className="mt-0.5 size-5 shrink-0 text-warning"
              aria-hidden
            />
          )}
          <div>
            <p className="text-sm font-semibold">
              {hasActiveSubscription
                ? `Abono vigente hasta el ${formatDate(venue.activeUntil!)}`
                : venue.activeUntil
                  ? `Abono vencido el ${formatDate(venue.activeUntil)}`
                  : "Sin abono activo"}
            </p>
            <p className="text-xs text-muted">
              {hasActiveSubscription
                ? `Quedan ${daysLeft} ${daysLeft === 1 ? "día" : "días"}. Si renovás ahora, los días se suman sobre tu vencimiento actual.`
                : "Elegí un plan abajo para habilitar tu complejo en el catálogo y recibir reservas."}
            </p>
          </div>
        </div>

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

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const highlighted = plan.id === "quarterly";
          const isLoadingThis = isPending && selectedPlan === plan.id;

          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-xl border p-5 transition-colors",
                highlighted
                  ? "border-accent bg-accent-soft/20 shadow-card"
                  : "border-line bg-surface",
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold tracking-tight">
                    {plan.name}
                  </h3>
                  {plan.badge ? (
                    <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-contrast">
                      {plan.badge}
                    </span>
                  ) : null}
                </div>

                <div>
                  <p className="font-display text-3xl font-black tracking-tight tabular-nums">
                    {formatARS(plan.priceArs)}
                  </p>
                  <p className="text-xs text-muted">
                    {plan.monthsLabel}
                    {plan.discountPercent > 0
                      ? ` · ${formatARS(plan.monthlyEquivalentArs)}/mes`
                      : ""}
                  </p>
                </div>

                {plan.discountPercent > 0 ? (
                  <p className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-xs font-semibold text-accent">
                    <Check className="size-3.5" aria-hidden />
                    {plan.discountPercent}% OFF · Ahorrás {formatARS(plan.savingsArs)}
                  </p>
                ) : null}

                <p className="text-xs text-foreground-secondary">
                  {plan.description}
                </p>
              </div>

              <Button
                type="button"
                variant={highlighted ? "primary" : "secondary"}
                className="mt-5 w-full"
                disabled={isPending || !mpConfigured}
                onClick={() => handleCheckout(plan.id)}
              >
                <CreditCard className="size-4" aria-hidden />
                {isLoadingThis
                  ? "Abriendo Mercado Pago..."
                  : hasActiveSubscription
                    ? `Sumar ${plan.days} días`
                    : `Elegir ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      {!mpConfigured ? (
        <p className="text-xs text-muted">
          Mercado Pago todavía no está configurado en el servidor (falta{" "}
          <code>MP_ACCESS_TOKEN</code>).
        </p>
      ) : null}

      <FormAlert status={feedback.status} message={feedback.message} />

      {payments.length > 0 ? (
        <div className="space-y-1.5 border-t border-line pt-4">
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
                  {payment.provider === "mercadopago"
                    ? "Mercado Pago"
                    : "Manual"}
                </span>
                <span className="text-muted">
                  +{payment.daysGranted} días
                  {payment.periodEnd
                    ? ` (hasta ${formatDate(payment.periodEnd)})`
                    : ""}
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
