import { env } from "@/core/config/env";
import { formatARS, formatDate, formatDateTime, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";

export type EmailTemplate =
  | "booking_created_player"
  | "booking_created_venue"
  | "booking_confirmed_player"
  | "booking_cancelled_player"
  | "booking_cancelled_venue"
  | "booking_reminder_player"
  | "booking_reminder_venue"
  | "venue_daily_summary";

export type BookingEmailPayload = {
  bookingId: string;
  venueName: string;
  venueSlug: string;
  venuePhone: string | null;
  courtName: string;
  playerName: string;
  playerPhone: string | null;
  teamName: string | null;
  startsAt: string;
  endsAt: string;
  priceTotal: number;
  status: "pending" | "confirmed" | "cancelled" | "completed" | "no_show" | "expired";
  cancellationHours: number;
  notes: string | null;
};

export type DailySummaryBooking = {
  courtName: string;
  startsAt: string;
  endsAt: string;
  playerName: string;
  teamName: string | null;
  status: string;
  priceTotal: number;
};

export type DailySummaryPayload = {
  venueName: string;
  date: string;
  bookings: DailySummaryBooking[];
};

export type TemplatePayload = BookingEmailPayload | DailySummaryPayload;

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function layout(title: string, content: string): string {
  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f4f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111411;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f4;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e5e2;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:20px 24px;border-bottom:1px solid #eef0ee;">
                <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:999px;background:#16a34a;color:#ffffff;font-weight:800;">T</span>
                <span style="margin-left:8px;font-size:16px;font-weight:700;">Timbo.</span>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;">${escapeHtml(title)}</h1>
                ${content}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;border-top:1px solid #eef0ee;color:#6b716b;font-size:12px;">
                Timbo. · Fútbol amateur · Argentina
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function paragraph(text: string): string {
  return `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#2f342f;">${text}</p>`;
}

function button(label: string, href: string): string {
  return `<p style="margin:20px 0 8px;"><a href="${escapeHtml(href)}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 18px;border-radius:8px;">${escapeHtml(label)}</a></p>`;
}

function bookingUrl(bookingId: string): string {
  return `${env.siteUrl.replace(/\/$/, "")}/reservas/${bookingId}`;
}

function venueUrl(slug: string): string {
  return `${env.siteUrl.replace(/\/$/, "")}/canchas/${slug}`;
}

function details(payload: BookingEmailPayload): string {
  const rows: Array<[string, string]> = [
    ["Complejo", payload.venueName],
    ["Cancha", payload.courtName],
    ["Fecha", formatDateTime(payload.startsAt)],
    ["Duración", `${formatTime(payload.startsAt)} a ${formatTime(payload.endsAt)}`],
    ["Precio", formatARS(payload.priceTotal)],
  ];
  if (payload.teamName) rows.push(["Equipo", payload.teamName]);
  if (payload.notes) rows.push(["Nota", payload.notes]);

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;border:1px solid #eef0ee;border-radius:8px;">
    ${rows
      .map(
        ([label, value], index) =>
          `<tr style="${index > 0 ? "border-top:1px solid #eef0ee;" : ""}">
            <td style="padding:8px 12px;font-size:12px;color:#6b716b;width:36%;">${escapeHtml(label)}</td>
            <td style="padding:8px 12px;font-size:14px;color:#111411;">${escapeHtml(value)}</td>
          </tr>`,
      )
      .join("")}
  </table>`;
}

function textDetails(payload: BookingEmailPayload): string {
  const lines = [
    `Complejo: ${payload.venueName}`,
    `Cancha: ${payload.courtName}`,
    `Fecha: ${formatDateTime(payload.startsAt)}`,
    `Precio: ${formatARS(payload.priceTotal)}`,
  ];
  if (payload.teamName) lines.push(`Equipo: ${payload.teamName}`);
  if (payload.notes) lines.push(`Nota: ${payload.notes}`);
  return lines.join("\n");
}

function bookingCreatedPlayer(payload: BookingEmailPayload): RenderedEmail {
  const pending = payload.status === "pending";
  const subject = pending
    ? `Recibimos tu reserva · ${payload.venueName}`
    : `Reserva confirmada · ${payload.venueName}`;
  const whatsapp = whatsappLink(
    payload.venuePhone,
    `Hola ${payload.venueName}, les escribo por mi reserva del ${formatDateTime(payload.startsAt)}.`,
  );
  const html = layout(
    pending ? "Tu reserva está reservada por 15 minutos" : "¡Reserva confirmada!",
    `${paragraph(`Hola ${escapeHtml(payload.playerName.split(" ")[0] || payload.playerName)}, ${pending ? "tomamos tu reserva" : "confirmamos tu reserva"} en <strong>${escapeHtml(payload.venueName)}</strong>.`)}
     ${details(payload)}
     ${pending ? paragraph("El complejo tiene 15 minutos para confirmarla. Si no responde, el horario se libera solo.") : paragraph("Te esperamos en la cancha. Llegá unos minutos antes.")}
     ${button("Ver mi reserva", bookingUrl(payload.bookingId))}
     ${whatsapp ? `<p style="margin:8px 0 0;font-size:13px;color:#6b716b;"><a href="${escapeHtml(whatsapp)}" style="color:#16a34a;">Escribir al complejo por WhatsApp</a></p>` : ""}`,
  );
  const text = `Hola ${payload.playerName}, ${pending ? "tomamos tu reserva" : "confirmamos tu reserva"} en ${payload.venueName}.\n\n${textDetails(payload)}\n\n${bookingUrl(payload.bookingId)}`;
  return { subject, html, text };
}

function bookingCreatedVenue(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Nueva reserva · ${payload.courtName} · ${formatDateTime(payload.startsAt)}`;
  const whatsapp = whatsappLink(
    payload.playerPhone,
    `Hola ${payload.playerName}, te escribo de ${payload.venueName} por tu reserva del ${formatDateTime(payload.startsAt)}.`,
  );
  const html = layout(
    "Nueva reserva en tu complejo",
    `${paragraph(`<strong>${escapeHtml(payload.playerName)}</strong> reservó <strong>${escapeHtml(payload.courtName)}</strong> para el ${escapeHtml(formatDateTime(payload.startsAt))}.`)}
     ${details(payload)}
     ${payload.status === "pending" ? paragraph("Está pendiente de confirmación: entrá al panel para confirmarla o cancelarla.") : paragraph("Ya quedó confirmada automáticamente.")}
     ${button("Abrir mis reservas", `${env.siteUrl.replace(/\/$/, "")}/panel/reservas`)}
     ${whatsapp ? `<p style="margin:8px 0 0;font-size:13px;color:#6b716b;"><a href="${escapeHtml(whatsapp)}" style="color:#16a34a;">Escribirle al jugador por WhatsApp</a></p>` : ""}`,
  );
  const text = `Nueva reserva de ${payload.playerName} en ${payload.venueName}.\n\n${textDetails(payload)}\n\nPanel: ${env.siteUrl}/panel/reservas`;
  return { subject, html, text };
}

function bookingConfirmedPlayer(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Tu reserva está confirmada · ${payload.venueName}`;
  const html = layout(
    "¡Confirmado!",
    `${paragraph(`El complejo confirmó tu reserva en <strong>${escapeHtml(payload.venueName)}</strong>.`)}
     ${details(payload)}
     ${button("Ver mi reserva", bookingUrl(payload.bookingId))}`,
  );
  const text = `Tu reserva en ${payload.venueName} está confirmada.\n\n${textDetails(payload)}\n\n${bookingUrl(payload.bookingId)}`;
  return { subject, html, text };
}

function bookingCancelledPlayer(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Reserva cancelada · ${payload.venueName}`;
  const html = layout(
    "Tu reserva fue cancelada",
    `${paragraph(`La reserva en <strong>${escapeHtml(payload.venueName)}</strong> para el ${escapeHtml(formatDateTime(payload.startsAt))} quedó cancelada.`)}
     ${paragraph("El horario ya está libre para otros equipos.")}
     ${button("Buscar otra cancha", `${env.siteUrl.replace(/\/$/, "")}/canchas`)}`,
  );
  const text = `Tu reserva en ${payload.venueName} para el ${formatDateTime(payload.startsAt)} fue cancelada.\n\nBuscá otra cancha: ${env.siteUrl}/canchas`;
  return { subject, html, text };
}

function bookingCancelledVenue(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Reserva cancelada · ${payload.courtName} · ${formatDateTime(payload.startsAt)}`;
  const html = layout(
    "Se canceló una reserva",
    `${paragraph(`<strong>${escapeHtml(payload.playerName)}</strong> canceló <strong>${escapeHtml(payload.courtName)}</strong> para el ${escapeHtml(formatDateTime(payload.startsAt))}.`)}
     ${paragraph("El horario volvió a quedar disponible en la grilla.")}
     ${button("Ver la agenda", `${env.siteUrl.replace(/\/$/, "")}/panel/reservas`)}`,
  );
  const text = `${payload.playerName} canceló ${payload.courtName} para el ${formatDateTime(payload.startsAt)}.`;
  return { subject, html, text };
}

function bookingReminderPlayer(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Recordatorio: jugás ${formatDate(payload.startsAt)} a las ${formatTime(payload.startsAt)}`;
  const whatsapp = whatsappLink(
    payload.venuePhone,
    `Hola ${payload.venueName}, te escribo por el turno del ${formatDateTime(payload.startsAt)}.`,
  );
  const html = layout(
    "Mañana tenés cancha",
    `${paragraph(`Te recordamos tu turno en <strong>${escapeHtml(payload.venueName)}</strong> (${escapeHtml(payload.courtName)}).`)}
     ${details(payload)}
     ${paragraph("Si no podés ir, cancelá para que otro equipo pueda usarlo.")}
     ${button("Ver mi reserva", bookingUrl(payload.bookingId))}
     ${whatsapp ? `<p style="margin:8px 0 0;font-size:13px;color:#6b716b;"><a href="${escapeHtml(whatsapp)}" style="color:#16a34a;">Escribir al complejo por WhatsApp</a></p>` : ""}`,
  );
  const text = `Recordatorio de tu turno en ${payload.venueName} (${payload.courtName}) el ${formatDateTime(payload.startsAt)}.\n\n${bookingUrl(payload.bookingId)}`;
  return { subject, html, text };
}

function bookingReminderVenue(payload: BookingEmailPayload): RenderedEmail {
  const subject = `Recordatorio de agenda · ${payload.courtName} · ${formatTime(payload.startsAt)}`;
  const html = layout(
    "Turno para mañana",
    `${paragraph(`Mañana a las <strong>${escapeHtml(formatTime(payload.startsAt))}</strong> tenés <strong>${escapeHtml(payload.courtName)}</strong> reservada por ${escapeHtml(payload.playerName)}${payload.teamName ? ` (${escapeHtml(payload.teamName)})` : ""}.`)}
     ${button("Ver la agenda", `${env.siteUrl.replace(/\/$/, "")}/panel/reservas`)}`,
  );
  const text = `Mañana a las ${formatTime(payload.startsAt)}: ${payload.courtName} reservada por ${payload.playerName}.`;
  return { subject, html, text };
}

function dailySummary(payload: DailySummaryPayload): RenderedEmail {
  const total = payload.bookings.reduce((sum, booking) => sum + booking.priceTotal, 0);
  const subject = `Agenda de hoy · ${payload.venueName} · ${payload.bookings.length} turno${payload.bookings.length === 1 ? "" : "s"}`;
  const rows = payload.bookings
    .map((booking) => {
      const who = booking.teamName ?? booking.playerName ?? "Reserva";
      const status =
        booking.status === "pending"
          ? " · pendiente"
          : booking.status === "cancelled"
            ? " · cancelada"
            : "";
      return `<tr>
        <td style="padding:8px 12px;font-size:14px;white-space:nowrap;">${escapeHtml(formatTime(booking.startsAt))}–${escapeHtml(formatTime(booking.endsAt))}</td>
        <td style="padding:8px 12px;font-size:14px;">${escapeHtml(booking.courtName)}<br /><span style="font-size:12px;color:#6b716b;">${escapeHtml(who)}${escapeHtml(status)}</span></td>
      </tr>`;
    })
    .join("");
  const html = layout(
    `Hoy tenés ${payload.bookings.length} turno${payload.bookings.length === 1 ? "" : "s"}`,
    `${paragraph(`Resumen de <strong>${escapeHtml(payload.venueName)}</strong> para ${escapeHtml(formatDate(`${payload.date}T12:00:00-03:00`))}.`)}
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #eef0ee;border-radius:8px;margin-bottom:16px;">${rows}</table>
     ${paragraph(`Facturación estimada del día: <strong>${escapeHtml(formatARS(total))}</strong>.`)}
     ${button("Abrir la agenda", `${env.siteUrl.replace(/\/$/, "")}/panel/reservas`)}`,
  );
  const text = `Agenda de ${payload.venueName} para ${payload.date}\n\n${payload.bookings
    .map((booking) => `${formatTime(booking.startsAt)} ${booking.courtName} · ${booking.teamName ?? booking.playerName} (${booking.status})`)
    .join("\n")}\n\nTotal estimado: ${formatARS(total)}`;
  return { subject, html, text };
}

export function renderTemplate(
  template: EmailTemplate,
  payload: TemplatePayload,
): RenderedEmail {
  switch (template) {
    case "booking_created_player":
      return bookingCreatedPlayer(payload as BookingEmailPayload);
    case "booking_created_venue":
      return bookingCreatedVenue(payload as BookingEmailPayload);
    case "booking_confirmed_player":
      return bookingConfirmedPlayer(payload as BookingEmailPayload);
    case "booking_cancelled_player":
      return bookingCancelledPlayer(payload as BookingEmailPayload);
    case "booking_cancelled_venue":
      return bookingCancelledVenue(payload as BookingEmailPayload);
    case "booking_reminder_player":
      return bookingReminderPlayer(payload as BookingEmailPayload);
    case "booking_reminder_venue":
      return bookingReminderVenue(payload as BookingEmailPayload);
    case "venue_daily_summary":
      return dailySummary(payload as DailySummaryPayload);
  }
}
