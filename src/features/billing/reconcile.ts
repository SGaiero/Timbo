import {
  getMercadoPagoConfig,
  getMercadoPagoOrder,
  getMercadoPagoPayment,
} from "@/features/billing/mercadopago";
import { getSubscriptionPlan } from "@/features/billing/plans";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseExternalReference(ref: string | null | undefined): {
  venueId: string | null;
  planId: string | null;
} {
  if (!ref) return { venueId: null, planId: null };
  const [venueId, planId] = ref.split(/[_:]/);
  return {
    venueId: venueId && UUID_REGEX.test(venueId) ? venueId : null,
    planId: planId ?? null,
  };
}

export async function reconcileMercadoPagoOrder(orderId: string): Promise<{
  applied: boolean;
  status?: string;
  venueId?: string;
  days?: number;
  error?: string;
}> {
  if (!getServiceRoleKey()) {
    return { applied: false, error: "Falta SUPABASE_SECRET_KEY" };
  }

  const order = await getMercadoPagoOrder(orderId);
  if (!order) return { applied: false };

  const isProcessed =
    order.status === "processed" ||
    order.transactions?.payments?.some(
      (p) => p.status === "processed" || p.status === "approved",
    );

  if (!isProcessed) {
    return { applied: false, status: order.status };
  }

  const { venueId, planId } = parseExternalReference(order.external_reference);
  if (!venueId) return { applied: false };

  const { priceArs, days } = getMercadoPagoConfig();
  const plan = planId ? getSubscriptionPlan(planId, priceArs) : null;
  const grantedDays = plan ? plan.days : days;
  const parsedAmount = Number(
    order.total_paid_amount ?? order.total_amount ?? 0,
  );

  const admin = createAdminClient();
  const { error } = await admin.rpc("apply_venue_subscription_payment", {
    p_venue_id: venueId,
    p_external_id: order.id,
    p_preference_id: order.id,
    p_amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
    p_days: grantedDays,
    p_raw_payload: order as unknown as NonNullable<Json>,
  });

  if (error) {
    console.error("[mp-reconcile] Error aplicando order:", error.message);
    return { applied: false, error: error.message };
  }

  return { applied: true, venueId, days: grantedDays };
}

export async function reconcileMercadoPagoPayment(paymentId: string): Promise<{
  applied: boolean;
  status?: string;
  venueId?: string;
  days?: number;
  error?: string;
}> {
  if (!getServiceRoleKey()) {
    return { applied: false, error: "Falta SUPABASE_SECRET_KEY" };
  }

  const payment = await getMercadoPagoPayment(paymentId);
  if (!payment) return { applied: false };

  if (payment.status !== "approved") {
    return { applied: false, status: payment.status };
  }

  const parsedRef = parseExternalReference(payment.external_reference);
  const venueId =
    parsedRef.venueId ??
    (payment.metadata?.venue_id && UUID_REGEX.test(payment.metadata.venue_id)
      ? payment.metadata.venue_id
      : null);

  if (!venueId) return { applied: false };

  const { priceArs, days } = getMercadoPagoConfig();
  const plan = parsedRef.planId
    ? getSubscriptionPlan(parsedRef.planId, priceArs)
    : null;
  const grantedDays = plan
    ? plan.days
    : typeof payment.metadata?.days === "number" && payment.metadata.days > 0
      ? Math.floor(payment.metadata.days)
      : days;

  const admin = createAdminClient();
  const { error } = await admin.rpc("apply_venue_subscription_payment", {
    p_venue_id: venueId,
    p_external_id: String(payment.id),
    p_preference_id: "",
    p_amount: payment.transaction_amount ?? 0,
    p_days: grantedDays,
    p_raw_payload: payment as unknown as NonNullable<Json>,
  });

  if (error) {
    console.error("[mp-reconcile] Error aplicando pago:", error.message);
    return { applied: false, error: error.message };
  }

  return { applied: true, venueId, days: grantedDays };
}
