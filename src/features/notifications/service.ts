import { after } from "next/server";
import { todayInArgentina } from "@/core/utils/datetime";
import { formatDateTime } from "@/core/utils/format";
import {
  createAdminClient,
  getServiceRoleKey,
} from "@/lib/supabase/admin";
import type { Database, Json } from "@/types/database.types";
import { sendEmail } from "./delivery";
import { sendPushToProfile, sendPushToProfiles } from "./push";
import {
  renderTemplate,
  type BookingEmailPayload,
  type DailySummaryPayload,
  type EmailTemplate,
  type TemplatePayload,
} from "./templates";

type AdminClient = ReturnType<typeof createAdminClient>;
type QueueInsert = Database["public"]["Tables"]["notification_queue"]["Insert"];
type QueueUpdate = Database["public"]["Tables"]["notification_queue"]["Update"];

type BookingEvent = "created" | "confirmed" | "cancelled" | "reminder";

type BookingContext = {
  bookingId: string;
  playerId: string;
  playerName: string;
  playerPhone: string | null;
  teamName: string | null;
  courtName: string;
  venueId: string;
  venueName: string;
  venueSlug: string;
  venuePhone: string | null;
  cancellationHours: number;
  startsAt: string;
  endsAt: string;
  priceTotal: number;
  status: BookingEmailPayload["status"];
  notes: string | null;
};

type Recipient = {
  email: string;
  name: string | null;
  profileId: string;
};

function adminOrNull(): AdminClient | null {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

/** Para que el cron pueda avisar si falta la service role key. */
export function isNotificationWorkerConfigured(): boolean {
  return getServiceRoleKey() !== null;
}

async function getRecipient(
  admin: AdminClient,
  profileId: string,
): Promise<Recipient | null> {
  const { data, error } = await admin.auth.admin.getUserById(profileId);
  if (error) return null;
  const email = data.user?.email?.trim();
  if (!email) return null;
  const name =
    typeof data.user?.user_metadata?.full_name === "string"
      ? data.user.user_metadata.full_name
      : null;
  return { email, name, profileId };
}

async function listVenueStaff(
  admin: AdminClient,
  venueId: string,
): Promise<Recipient[]> {
  const { data, error } = await admin
    .from("venue_staff")
    .select("profile_id")
    .eq("venue_id", venueId);

  if (error) return [];

  const seen = new Set<string>();
  const recipients: Recipient[] = [];

  for (const row of data ?? []) {
    const recipient = await getRecipient(admin, row.profile_id);
    if (!recipient || seen.has(recipient.email)) continue;
    seen.add(recipient.email);
    recipients.push(recipient);
  }

  return recipients;
}

async function queueEmail(
  input: {
    template: EmailTemplate;
    payload: TemplatePayload;
    recipient: string;
    recipientName?: string | null;
    dedupeKey?: string;
    scheduledFor?: string;
  },
  admin: AdminClient,
): Promise<boolean> {
  const rendered = renderTemplate(input.template, input.payload);

  const row: QueueInsert = {
    template: input.template,
    recipient: input.recipient,
    recipient_name: input.recipientName ?? null,
    subject: rendered.subject,
    body_html: rendered.html,
    body_text: rendered.text,
    payload: input.payload as unknown as NonNullable<Json>,
    dedupe_key: input.dedupeKey ?? null,
    ...(input.scheduledFor ? { scheduled_for: input.scheduledFor } : {}),
  };

  const { data, error } = await admin
    .from("notification_queue")
    .upsert(row, {
      onConflict: "dedupe_key",
      ignoreDuplicates: true,
    })
    .select("id");

  if (error && error.code !== "23505") {
    console.error("[notifications] no se pudo encolar:", error.message);
    return false;
  }

  // Con `ignoreDuplicates`, un duplicado vuelve sin filas: no lo contamos como
  // encolado para que las métricas del cron sean reales.
  return (data?.length ?? 0) > 0;
}

async function loadBookingContext(
  admin: AdminClient,
  bookingId: string,
): Promise<BookingContext | null> {
  const { data: booking, error } = await admin
    .from("bookings")
    .select(
      "id,profile_id,team_id,court_id,starts_at,ends_at,status,price_total,notes",
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (error || !booking) return null;

  const { data: court } = await admin
    .from("courts")
    .select("name,venue_id")
    .eq("id", booking.court_id)
    .maybeSingle();
  if (!court) return null;

  const { data: venue } = await admin
    .from("venues")
    .select("id,name,slug,phone,cancellation_hours")
    .eq("id", court.venue_id)
    .maybeSingle();
  if (!venue) return null;

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name,phone")
    .eq("id", booking.profile_id)
    .maybeSingle();

  let teamName: string | null = null;
  if (booking.team_id) {
    const { data: team } = await admin
      .from("teams")
      .select("name")
      .eq("id", booking.team_id)
      .maybeSingle();
    teamName = team?.name ?? null;
  }

  return {
    bookingId: booking.id,
    playerId: booking.profile_id,
    playerName: profile?.full_name ?? "Jugador",
    playerPhone: profile?.phone ?? null,
    teamName,
    courtName: court.name,
    venueId: venue.id,
    venueName: venue.name,
    venueSlug: venue.slug,
    venuePhone: venue.phone,
    cancellationHours: venue.cancellation_hours,
    startsAt: booking.starts_at,
    endsAt: booking.ends_at,
    priceTotal: booking.price_total,
    status: booking.status,
    notes: booking.notes,
  };
}

function toPayload(context: BookingContext): BookingEmailPayload {
  return {
    bookingId: context.bookingId,
    venueName: context.venueName,
    venueSlug: context.venueSlug,
    venuePhone: context.venuePhone,
    courtName: context.courtName,
    playerName: context.playerName,
    playerPhone: context.playerPhone,
    teamName: context.teamName,
    startsAt: context.startsAt,
    endsAt: context.endsAt,
    priceTotal: context.priceTotal,
    status: context.status,
    cancellationHours: context.cancellationHours,
    notes: context.notes,
  };
}

const playerTemplates: Record<BookingEvent, EmailTemplate> = {
  created: "booking_created_player",
  confirmed: "booking_confirmed_player",
  cancelled: "booking_cancelled_player",
  reminder: "booking_reminder_player",
};

/**
 * Al crear, el jugador recibe el mail de “recibida” si quedó pendiente, o el de
 * “confirmada” si la cancha confirma sola.
 */
function playerTemplate(
  event: BookingEvent,
  status: BookingContext["status"],
): EmailTemplate {
  if (event === "created" && status === "confirmed") {
    return "booking_confirmed_player";
  }
  return playerTemplates[event];
}

const venueTemplates: Record<BookingEvent, EmailTemplate | null> = {
  created: "booking_created_venue",
  confirmed: null,
  cancelled: "booking_cancelled_venue",
  reminder: "booking_reminder_venue",
};

async function dispatchBookingEvent(
  event: BookingEvent,
  bookingId: string,
  actorId?: string | null,
  existingAdmin?: AdminClient,
): Promise<number> {
  const admin = existingAdmin ?? adminOrNull();
  if (!admin) return 0;

  const context = await loadBookingContext(admin, bookingId);
  if (!context) return 0;

  const payload = toPayload(context);
  const staff = await listVenueStaff(admin, context.venueId);
  const actorIsPlayer = actorId === context.playerId;
  const actorIsStaff = actorId ? staff.some((person) => person.profileId === actorId) : false;

  let queued = 0;

  // El jugador recibe un mail en todos los eventos salvo cuando él mismo
  // cancela: no necesita avisarse a sí mismo.
  const skipPlayer = event === "cancelled" && actorIsPlayer;

  if (!skipPlayer) {
    const player = await getRecipient(admin, context.playerId);
    if (player) {
      const ok = await queueEmail(
        {
          template: playerTemplate(event, context.status),
          payload,
          recipient: player.email,
          recipientName: context.playerName,
          dedupeKey: `${event}:${bookingId}:${player.email}`,
        },
        admin,
      );
      if (ok) queued++;
    }
  }

  const venueTemplate = venueTemplates[event];
  if (venueTemplate && !actorIsStaff) {
    for (const person of staff) {
      const ok = await queueEmail(
        {
          template: venueTemplate,
          payload,
          recipient: person.email,
          recipientName: person.name,
          dedupeKey: `${event}:${bookingId}:${person.email}`,
        },
        admin,
      );
      if (ok) queued++;
    }
  }

  const when = formatDateTime(context.startsAt);
  const pushJobs: Promise<number>[] = [];

  if (!skipPlayer) {
    const playerTitle =
      event === "confirmed" || (event === "created" && context.status === "confirmed")
        ? `Turno confirmado en ${context.venueName}`
        : event === "cancelled"
          ? `Turno cancelado en ${context.venueName}`
          : event === "reminder"
            ? `Recordatorio: jugás en ${context.venueName}`
            : `Reserva recibida en ${context.venueName}`;
    pushJobs.push(
      sendPushToProfile(context.playerId, {
        title: playerTitle,
        body: `${context.courtName} · ${when}`,
        href: `/reservas/${context.bookingId}`,
      }),
    );
  }

  if (venueTemplate && !actorIsStaff && staff.length > 0) {
    const staffTitle =
      event === "created"
        ? `Nueva reserva en ${context.venueName}`
        : event === "cancelled"
          ? `Reserva cancelada en ${context.venueName}`
          : `Turno próximo en ${context.venueName}`;
    pushJobs.push(
      sendPushToProfiles(
        staff.map((p) => p.profileId),
        {
          title: staffTitle,
          body: `${context.courtName} · ${when}`,
          href: `/panel/reservas#reserva-${context.bookingId}`,
        },
      ),
    );
  }

  if (pushJobs.length > 0) {
    after(async () => {
      await Promise.allSettled(pushJobs);
    });
  }

  return queued;
}

/**
 * Encola los mails de un evento. Es rápido (solo INSERTs) y no bloquea la
 * respuesta; el envío real corre en `processNotificationQueue`.
 */
export async function notifyBookingCreated(bookingId: string): Promise<number> {
  return dispatchBookingEvent("created", bookingId);
}

export async function notifyBookingConfirmed(bookingId: string): Promise<number> {
  return dispatchBookingEvent("confirmed", bookingId);
}

export async function notifyBookingCancelled(
  bookingId: string,
  actorId?: string | null,
): Promise<number> {
  return dispatchBookingEvent("cancelled", bookingId, actorId);
}

/**
 * Envía una notificación in-app (campana) y/o push nativo a los perfiles indicados.
 */
export async function notifyUsersWithPush(input: {
  profileIds: string[];
  kind: string;
  title: string;
  body?: string | null;
  href?: string | null;
  saveInApp?: boolean;
}): Promise<void> {
  const uniqueIds = [...new Set(input.profileIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const admin = adminOrNull();
  if (admin && input.saveInApp !== false) {
    const rows = uniqueIds.map((profileId) => ({
      profile_id: profileId,
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
    }));
    const { error } = await admin.from("user_notifications").insert(rows);
    if (error) {
      console.error("[notifications] error guardando user_notifications:", error.message);
    }
  }

  after(async () => {
    await sendPushToProfiles(uniqueIds, {
      title: input.title,
      body: input.body ?? "",
      ...(input.href ? { href: input.href } : {}),
    });
  });
}

/** Programa un flush best-effort después de responder (el cron reintenta). */
export function flushNotificationsSoon(limit = 25): void {
  after(() => processNotificationQueue(limit));
}

export type QueueProcessResult = {
  claimed: number;
  sent: number;
  failed: number;
  retried: number;
  skipped: number;
};

async function updateRow(
  admin: AdminClient,
  id: string,
  patch: QueueUpdate,
): Promise<void> {
  const { error } = await admin
    .from("notification_queue")
    .update(patch)
    .eq("id", id);
  if (error) {
    console.error("[notifications] no se pudo actualizar la cola:", error.message);
  }
}

export async function processNotificationQueue(
  limit = 25,
): Promise<QueueProcessResult> {
  const empty: QueueProcessResult = {
    claimed: 0,
    sent: 0,
    failed: 0,
    retried: 0,
    skipped: 0,
  };

  const admin = adminOrNull();
  if (!admin) return empty;

  const { data, error } = await admin.rpc("claim_notification_batch", {
    p_limit: limit,
  });

  if (error) {
    console.error("[notifications] no se pudo reclamar la cola:", error.message);
    return empty;
  }

  const rows = data ?? [];
  const result: QueueProcessResult = { ...empty, claimed: rows.length };

  for (const row of rows) {
    if (
      row.channel !== "email" ||
      !row.recipient ||
      !row.subject ||
      !row.body_html
    ) {
      await updateRow(admin, row.id, {
        status: "skipped",
        claimed_at: null,
        last_error: "Notificación incompleta",
      });
      result.skipped++;
      continue;
    }

    const sent = await sendEmail({
      to: row.recipient,
      subject: row.subject,
      html: row.body_html,
      text: row.body_text ?? "",
    });

    if (sent.ok) {
      await updateRow(admin, row.id, {
        status: "sent",
        sent_at: new Date().toISOString(),
        claimed_at: null,
        last_error: null,
      });
      result.sent++;
      continue;
    }

    if (row.attempts >= 3) {
      await updateRow(admin, row.id, {
        status: "failed",
        claimed_at: null,
        last_error: sent.error,
      });
      result.failed++;
      continue;
    }

    const retryAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    await updateRow(admin, row.id, {
      status: "pending",
      claimed_at: null,
      scheduled_for: retryAt,
      last_error: sent.error,
    });
    result.retried++;
  }

  return result;
}

/** Recordatorios para los turnos que ocurren entre 24 y 48 horas. */
export async function enqueueReminders(): Promise<number> {
  const admin = adminOrNull();
  if (!admin) return 0;

  const from = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const to = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const { data, error } = await admin
    .from("bookings")
    .select("id")
    .eq("status", "confirmed")
    .gte("starts_at", from)
    .lt("starts_at", to)
    .order("starts_at", { ascending: true })
    .limit(100);

  if (error) {
    console.error("[notifications] no se pudieron leer recordatorios:", error.message);
    return 0;
  }

  let queued = 0;
  for (const booking of data ?? []) {
    queued += await dispatchBookingEvent("reminder", booking.id, null, admin);
  }
  return queued;
}

type DailySummaryRow = {
  id: string;
  court_id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  price_total: number;
  teams: { name: string } | null;
  courts: { name: string } | null;
  profiles: { full_name: string } | null;
};

/** Resumen de agenda del día para cada complejo, una vez por día. */
export async function enqueueDailySummaries(): Promise<number> {
  const admin = adminOrNull();
  if (!admin) return 0;

  const date = todayInArgentina();
  const start = new Date(`${date}T00:00:00-03:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const { data: venues, error: venuesError } = await admin
    .from("venues")
    .select("id,name")
    .eq("status", "active")
    .limit(100);

  if (venuesError) {
    console.error("[notifications] no se pudieron leer complejos:", venuesError.message);
    return 0;
  }

  let queued = 0;

  for (const venue of venues ?? []) {
    const { data, error } = await admin
      .from("bookings")
      .select(
        "id,court_id,starts_at,ends_at,status,price_total,teams(name),courts!inner(name,venue_id),profiles!bookings_profile_id_fkey(full_name)",
      )
      .eq("courts.venue_id", venue.id)
      .gte("starts_at", start.toISOString())
      .lt("starts_at", end.toISOString())
      .in("status", ["pending", "confirmed", "completed", "no_show"])
      .order("starts_at", { ascending: true })
      .limit(100);

    if (error) {
      console.error(
        `[notifications] no se pudo leer la agenda de ${venue.name}:`,
        error.message,
      );
      continue;
    }

    const rows = (data ?? []) as unknown as DailySummaryRow[];
    if (rows.length === 0) continue;

    const payload: DailySummaryPayload = {
      venueName: venue.name,
      date,
      bookings: rows.map((row) => ({
        courtName: row.courts?.name ?? "Cancha",
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        playerName: row.profiles?.full_name ?? "Jugador",
        teamName: row.teams?.name ?? null,
        status: row.status,
        priceTotal: row.price_total,
      })),
    };

    const staff = await listVenueStaff(admin, venue.id);
    for (const person of staff) {
      const ok = await queueEmail(
        {
          template: "venue_daily_summary",
          payload,
          recipient: person.email,
          recipientName: person.name,
          dedupeKey: `summary:${venue.id}:${date}:${person.email}`,
        },
        admin,
      );
      if (ok) queued++;
    }
  }

  return queued;
}
