import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  Swords,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDate, formatDateTime, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import {
  reconcileBookingByExternalReference,
  reconcileBookingMercadoPagoPayment,
} from "@/features/billing/booking-mercadopago";
import { CancelBookingButton } from "@/features/bookings/components/cancel-booking-button";
import { RetryBookingPaymentButton } from "@/features/bookings/components/retry-booking-payment-button";
import { getBookingById } from "@/features/bookings/data/queries";
import { getChallengeByBookingId } from "@/features/matchmaking/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Detalle de reserva" };

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    pago?: string;
    payment_id?: string;
    collection_id?: string;
    status?: string;
    collection_status?: string;
  }>;
}) {
  const { id } = await params;
  const { pago, payment_id, collection_id, status, collection_status } =
    await searchParams;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/reservas/${id}`);

  let booking = await getBookingById(id);
  if (!booking) notFound();

  const rawPaymentId = payment_id || collection_id || "";
  const mpPaymentId =
    rawPaymentId && rawPaymentId !== "null" && rawPaymentId !== "undefined"
      ? rawPaymentId
      : "";
  const returnedApproved =
    pago === "ok" || status === "approved" || collection_status === "approved";

  if (booking.paymentStatus !== "approved" && booking.venueMpConnected) {
    let applied = false;
    if (mpPaymentId) {
      const reconciled = await reconcileBookingMercadoPagoPayment(
        mpPaymentId,
        booking.venueId,
      );
      applied = reconciled.applied;
    }
    if (!applied && returnedApproved) {
      const fallback = await reconcileBookingByExternalReference(
        `booking:${booking.id}`,
        booking.venueId,
      );
      applied = fallback.applied;
    }
    if (applied) {
      booking = (await getBookingById(id)) ?? booking;
    }
  }

  const [teams, publishedChallenge] = await Promise.all([
    listMyTeams(),
    getChallengeByBookingId(booking.id),
  ]);
  const team = booking.teamId
    ? teams.find((item) => item.id === booking.teamId)
    : null;
  const isCaptain = team?.role === "captain";
  const isUpcoming =
    new Date(booking.startsAt).getTime() > Date.now() &&
    ["pending", "confirmed"].includes(booking.status);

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
    <div className="space-y-6">
      <div>
        <Link
          href="/reservas"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Mis reservas
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-0.5">
            <h1 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">
              {booking.venueName}
            </h1>
            <p className="text-xs text-muted">{booking.courtName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {booking.paymentStatus === "approved" ? (
              <Badge tone="success">Pagada con Mercado Pago</Badge>
            ) : booking.paymentStatus === "pending" && booking.status === "pending" ? (
              <Badge tone="warning">Pago pendiente</Badge>
            ) : null}
            <BookingStatusBadge status={booking.status} />
          </div>
        </div>
      </div>

      {booking.paymentStatus === "approved" && pago === "ok" ? (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success"
        >
          ¡Pago acreditado! Tu turno quedó confirmado.
        </p>
      ) : pago === "pendiente" ? (
        <p
          role="status"
          className="rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs font-medium text-warning"
        >
          Tu pago está en proceso en Mercado Pago. Apenas se acredite se confirma el turno.
        </p>
      ) : pago === "error" && booking.status === "pending" ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          El pago no se completó. Podés reintentarlo antes de que venza la reserva.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Detalle del turno
              </span>
            </div>
            <dl className="divide-y divide-line text-xs">
              <div className="flex items-start gap-3 px-3.5 py-3">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <div>
                  <dt className="text-muted">Fecha y horario</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                    {formatDate(booking.startsAt)} · {formatTime(booking.startsAt)}–
                    {formatTime(booking.endsAt)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 px-3.5 py-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <div>
                  <dt className="text-muted">Dirección</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {booking.venueAddress} · {booking.venueCity}
                  </dd>
                  <Link
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-block font-medium text-accent hover:underline"
                  >
                    Ver en el mapa
                  </Link>
                </div>
              </div>

              <div className="flex items-start gap-3 px-3.5 py-3">
                <Users className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <div>
                  <dt className="text-muted">Equipo y total</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {booking.teamName ?? "Reserva personal"} ·{" "}
                    <span className="tabular-nums">
                      {booking.priceTotal > 0
                        ? formatARS(booking.priceTotal)
                        : "Sin cargo"}
                    </span>
                  </dd>
                  {booking.priceTotal > 0 &&
                  booking.paidAmount !== null &&
                  booking.paidAmount > 0 &&
                  booking.paidAmount < booking.priceTotal ? (
                    <dd className="mt-1 text-xs text-muted">
                      Seña pagada online:{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatARS(booking.paidAmount)}
                      </span>
                      {" · "}
                      {booking.venuePaidAt ? (
                        <span className="font-medium text-success">
                          Saldo abonado en cancha ({formatARS(booking.venuePaidAmount ?? booking.priceTotal - booking.paidAmount)})
                        </span>
                      ) : (
                        <span>
                          Saldo en cancha:{" "}
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatARS(booking.priceTotal - booking.paidAmount)}
                          </span>
                        </span>
                      )}
                    </dd>
                  ) : booking.venuePaidAt && booking.venuePaidAmount ? (
                    <dd className="mt-1 text-xs font-medium text-success">
                      Cobrado en cancha ({formatARS(booking.venuePaidAmount)})
                    </dd>
                  ) : null}
                </div>
              </div>

              {booking.venuePhone ? (
                <div className="flex items-start gap-3 px-3.5 py-3">
                  <Phone className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <div>
                    <dt className="text-muted">Contacto del complejo</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-3">
                      <a
                        href={`tel:${booking.venuePhone}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {booking.venuePhone}
                      </a>
                      {whatsapp ? (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-accent hover:underline"
                        >
                          Escribir por WhatsApp
                        </a>
                      ) : null}
                    </dd>
                  </div>
                </div>
              ) : null}

              {booking.notes ? (
                <div className="px-3.5 py-3">
                  <dt className="text-muted">Notas</dt>
                  <dd className="mt-0.5 text-foreground-secondary">{booking.notes}</dd>
                </div>
              ) : null}
            </dl>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="space-y-4 lg:sticky lg:top-16">
            {booking.status === "pending" &&
            booking.paymentStatus !== "approved" &&
            booking.venueMpConnected &&
            booking.priceTotal > 0 ? (
              <section className="overflow-hidden rounded-lg border border-accent/40 bg-accent-soft/40 p-3.5">
                <p className="text-xs font-semibold text-foreground">
                  Completá el pago
                </p>
                <p className="mt-1 mb-3 text-xs text-foreground-secondary">
                  El turno queda apartado por 15 minutos hasta que se acredite en
                  Mercado Pago.
                </p>
                <RetryBookingPaymentButton bookingId={booking.id} />
              </section>
            ) : null}

            {isCaptain && isUpcoming ? (
              <section className="overflow-hidden rounded-lg border border-line bg-surface p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Swords className="size-3.5 text-accent" aria-hidden />
                  ¿Te falta rival?
                </p>
                <p className="mt-1 mb-3 text-xs text-muted">
                  Publicá este turno como partido abierto o privado con la cancha
                  ya cargada.
                </p>
                {publishedChallenge ? (
                  <div className="space-y-2">
                    <Badge tone="success">Partido ya publicado</Badge>
                    <Link
                      href={`/buscar-partido/${publishedChallenge.id}`}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                    >
                      Ver partido
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/buscar-partido?publicar=1&bookingId=${booking.id}#publicar`}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <Swords className="size-3.5" aria-hidden />
                    Publicar partido
                  </Link>
                )}
              </section>
            ) : null}

            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Cancelación
                </span>
              </div>
              <div className="space-y-2.5 p-3.5 text-xs">
                <p className="text-foreground-secondary">
                  {booking.venueCancellationHours > 0
                    ? `Sin cargo hasta ${booking.venueCancellationHours} horas antes del turno.`
                    : "Podés cancelar sin cargo hasta el inicio del turno."}
                </p>
                {withinWindow ? (
                  <p className="rounded bg-warning-soft px-2.5 py-2 text-warning">
                    Faltan menos de {booking.venueCancellationHours} h: ya no se
                    puede cancelar desde la app.{" "}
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
                  <div className="flex justify-end pt-1">
                    <CancelBookingButton bookingId={booking.id} />
                  </div>
                ) : null}
              </div>
            </section>
          </div>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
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
        <p className="rounded-lg border border-line bg-surface-sunken px-3 py-2 text-xs text-muted">
          Cancelada el {formatDateTime(booking.cancelledAt)}
          {booking.cancellationReason ? `: ${booking.cancellationReason}` : "."}
        </p>
      ) : null}
    </div>
  );
}
