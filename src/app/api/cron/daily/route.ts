import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/features/notifications/cron";
import {
  enqueueDailySummaries,
  enqueueReminders,
  isNotificationWorkerConfigured,
  processNotificationQueue,
} from "@/features/notifications/service";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Job diario (Vercel Cron / curl). Hace cuatro cosas:
 * 1. Suspende complejos cuyo abono venció.
 * 2. Reintenta la cola pendiente.
 * 3. Encola recordatorios de turnos de las próximas 24–48 h.
 * 4. Encola el resumen de agenda del día para cada complejo.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  let expiredVenues = 0;
  if (isNotificationWorkerConfigured()) {
    const admin = createAdminClient();
    const { data } = await admin.rpc("expire_venue_subscriptions");
    expiredVenues = data ?? 0;
  }

  const first = await processNotificationQueue(50);
  const reminders = await enqueueReminders();
  const summaries = await enqueueDailySummaries();
  const second = await processNotificationQueue(50);

  return NextResponse.json({
    ok: true,
    workerConfigured: isNotificationWorkerConfigured(),
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    expiredVenues,
    processed: first,
    remindersQueued: reminders,
    summariesQueued: summaries,
    delivered: second,
  });
}
