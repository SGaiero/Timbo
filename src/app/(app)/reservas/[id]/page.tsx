import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Info,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDate, formatDateTime, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import { CancelBookingButton } from "@/features/bookings/components/cancel-booking-button";
import { getBookingById } from "@/features/bookings/data/queries";

export const metadata: Metadata = { title: "Detalle de reserva" };

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/reservas/${id}`);

  const booking = await getBookingById(id);
  if (!booking) notFound();

  const startsAt = new Date(booking.startsAt).getTime();
  const hoursUntilStart = (startsAt - Date.now()) / (60 * 60 * 1000);
  const withinWindow =
    booking.status === "confirmed" &&
    startsAt > Date.now() &&
    booking.venueCancellationHours > 0 &&
    hoursUntilStart < booking.venueCancellationHours;
  const cancellable =
    (booking.status === "pending" || booking.status === "confirmed") &&
    startsAt > Date.now() &&
    (booking.status === "pending" || !withinWindow);

  const whatsapp = whatsappLink(
    booking.venuePhone,
    `Hola ${booking.venueName}, te escribo por mi reserva del ${formatDateTime(booking.startsAt)}.`,
  );

  const mapsQuery = [booking.venueName, booking.venueAddress, booking.venueCity]
    .filter(Boolean)
    .join(", ");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;

  return (
    <div className="space-y-5">
      <Link
        href="/reservas"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Mis reservas
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Reserva
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {booking.venueName}
          </h1>
          <p className="text-sm text-muted">{booking.courtName}</p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <Card>
        <CardContent className="gap-4">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-sm font-semibold">{formatDate(booking.startsAt)}</p>
              <p className="text-sm text-muted">
                {formatTime(booking.startsAt)} a {formatTime(booking.endsAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{booking.venueAddress}</p>
              <p className="text-sm text-muted">{booking.venueCity}</p>
              <Link
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-sm font-medium text-accent hover:underline"
              >
                Ver en el mapa
              </Link>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Users className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-sm font-semibold">
                {booking.teamName ?? "Reserva personal"}
              </p>
              <p className="text-sm text-muted">
                {booking.priceTotal > 0 ? formatARS(booking.priceTotal) : "Sin cargo"}
              </p>
            </div>
          </div>

          {booking.venuePhone ? (
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
              <div>
                <a
                  href={`tel:${booking.venuePhone}`}
                  className="text-sm font-semibold hover:underline"
                >
                  {booking.venuePhone}
                </a>
                <p className="text-sm text-muted">Contacto del complejo</p>
                {whatsapp ? (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-accent hover:underline"
                  >
                    Escribir por WhatsApp
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="size-4 text-accent" aria-hidden />
            Política de cancelación
          </CardTitle>
        </CardHeader>
        <CardContent className="gap-2">
          <p className="text-sm text-foreground-secondary">
            {booking.venueCancellationHours > 0
              ? `Cancelá sin cargo hasta ${booking.venueCancellationHours} horas antes del turno.`
              : "Podés cancelar sin cargo hasta el inicio del turno."}
          </p>
          <p className="text-xs text-muted">
            Al cancelar, el horario se libera para otros equipos.
          </p>
          {withinWindow ? (
            <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm text-warning">
              Faltan menos de {booking.venueCancellationHours} h para el turno, así
              que ya no se puede cancelar desde la app.{" "}
              {whatsapp ? (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  Escribile al complejo
                </a>
              ) : (
                "Contactá al complejo."
              )}
            </p>
          ) : null}
          {cancellable ? (
            <div className="mt-2 flex justify-end">
              <CancelBookingButton bookingId={booking.id} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      {booking.notes ? (
        <Card>
          <CardHeader>
            <CardTitle>Notas de la reserva</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-foreground-secondary">
              {booking.notes}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5" aria-hidden />
          Reservada el {formatDateTime(booking.createdAt)}
        </span>
        {booking.venueSlug ? (
          <Link
            href={`/canchas/${booking.venueSlug}`}
            className="font-medium text-accent hover:underline"
          >
            Volver a reservar en este complejo
          </Link>
        ) : null}
      </div>

      {booking.cancelledAt ? (
        <p className="rounded-md border border-line bg-surface-sunken px-3 py-2 text-xs text-muted">
          Cancelada el {formatDateTime(booking.cancelledAt)}
          {booking.cancellationReason ? `: ${booking.cancellationReason}` : "."}
        </p>
      ) : null}
    </div>
  );
}
