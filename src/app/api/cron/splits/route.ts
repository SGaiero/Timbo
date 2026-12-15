import { NextResponse } from "next/server";
import { expireAndRefundUnmatchedSplitBookings } from "@/features/billing/booking-mercadopago";
import { isCronAuthorized } from "@/features/notifications/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Endpoint liviano para ejecutar cada 15–30 min (por ej. cron-job.org o GitHub Actions):
 * vence y reembolsa turnos 50/50 que quedaron sin rival antes del límite.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const result = await expireAndRefundUnmatchedSplitBookings();
  return NextResponse.json({
    ok: result.errors.length === 0,
    expiredSplits: result.expiredCount,
    refundedSplits: result.refundedCount,
    ...(result.errors.length > 0 ? { errors: result.errors } : {}),
  });
}
