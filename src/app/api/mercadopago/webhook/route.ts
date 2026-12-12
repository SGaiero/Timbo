import { NextResponse } from "next/server";
import { reconcileBookingMercadoPagoPayment } from "@/features/billing/booking-mercadopago";
import { verifyMercadoPagoSignature } from "@/features/billing/mercadopago";
import {
  reconcileMercadoPagoOrder,
  reconcileMercadoPagoPayment,
} from "@/features/billing/reconcile";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  const venueId = url.searchParams.get("venue_id") ?? "";

  if (
    UUID_RE.test(venueId) &&
    !resourceId.startsWith("ORD") &&
    (!topic || topic === "payment")
  ) {
    const result = await reconcileBookingMercadoPagoPayment(resourceId, venueId);
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, ...result });
  }

  if (!verifyMercadoPagoSignature(request, resourceId)) {
    return new NextResponse("Firma inválida", { status: 401 });
  }

  if (
    topic === "order" ||
    body?.action?.startsWith("order.") ||
    resourceId.startsWith("ORD")
  ) {
    const result = await reconcileMercadoPagoOrder(resourceId);
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, ...result });
  }

  if (topic && topic !== "payment") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const result = await reconcileMercadoPagoPayment(resourceId);
  if (result.error) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, ...result });
}
