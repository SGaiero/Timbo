import { NextResponse } from "next/server";
import {
  getMercadoPagoConfig,
  getMercadoPagoOrder,
  getMercadoPagoPayment,
  verifyMercadoPagoSignature,
} from "@/features/billing/mercadopago";
import { getSubscriptionPlan } from "@/features/billing/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

export const dynamic = "force-dynamic";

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

export async function POST(request: Request) {
  const url = new URL(request.url);
  const body = (await request.json().catch(() => null)) as {
    type?: string;
    topic?: string;
    action?: string;
    data?: { id?: string | number };
    id?: string | number;
  } | null;

  const topic = body?.type ?? body?.topic ?? url.searchParams.get("topic") ?? "";
  const rawId =
    body?.data?.id ??
    url.searchParams.get("data.id") ??
    body?.id ??
    url.searchParams.get("id");

  if (!rawId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const resourceId = String(rawId);
  if (!verifyMercadoPagoSignature(request, resourceId)) {
    return new NextResponse("Firma inválida", { status: 401 });
  }

  const { priceArs, days } = getMercadoPagoConfig();

  // Flujo moderno: Orders API (type === "order" o action "order.*")
  if (topic === "order" || body?.action?.startsWith("order.")) {
    const order = await getMercadoPagoOrder(resourceId);
    if (!order) {
      return NextResponse.json({ ok: true, found: false });
    }

    const isProcessed =
      order.status === "processed" ||
      order.transactions?.payments?.some(
        (p) => p.status === "processed" || p.status === "approved",
      );

    if (!isProcessed) {
      return NextResponse.json({ ok: true, status: order.status });
    }

    const { venueId, planId } = parseExternalReference(order.external_reference);
    if (!venueId) {
      return NextResponse.json({ ok: true, missingVenue: true });
    }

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
      console.error("[mp-webhook] Error aplicando order:", error.message);
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      applied: true,
      venueId,
      days: grantedDays,
    });
  }

  // Fallback: notificaciones de tipo "payment"
  if (topic && topic !== "payment") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const payment = await getMercadoPagoPayment(resourceId);
  if (!payment) {
    return NextResponse.json({ ok: true, found: false });
  }

  if (payment.status !== "approved") {
    return NextResponse.json({ ok: true, status: payment.status });
  }

  const parsedRef = parseExternalReference(payment.external_reference);
  const venueId =
    parsedRef.venueId ??
    (payment.metadata?.venue_id && UUID_REGEX.test(payment.metadata.venue_id)
      ? payment.metadata.venue_id
      : null);

  if (!venueId) {
    return NextResponse.json({ ok: true, missingVenue: true });
  }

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
    console.error("[mp-webhook] Error aplicando pago:", error.message);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    applied: true,
    venueId,
    days: grantedDays,
  });
}
