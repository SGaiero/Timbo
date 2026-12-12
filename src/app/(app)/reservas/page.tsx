import { CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { CancelBookingButton } from "@/features/bookings/components/cancel-booking-button";
import { listMyBookings } from "@/features/bookings/data/queries";

export const metadata: Metadata = { title: "Mis reservas" };

export default async function BookingsPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div>
        <PageHeader title="Mis reservas" />
        <EmptyState
          icon={CalendarDays}
          title="Entrá para ver tus reservas"
          description="Con tu cuenta podés reservar, cancelar y seguir tus turnos."
          action={
            <Link
              href="/login?next=/reservas"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const bookings = await listMyBookings();
  const now = Date.now();
  const upcoming = bookings
    .filter((booking) => new Date(booking.endsAt).getTime() >= now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const past = bookings.filter((booking) => new Date(booking.endsAt).getTime() < now);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tu agenda"
        title="Mis reservas"
        description="Turnos confirmados, pendientes y jugados."
        action={
          <Link
            href="/canchas"
            className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
          >
            Reservar
          </Link>
        }
      />

      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Todavía no reservaste"
          description="Elegí un complejo y un horario libre. En 30 segundos tenés cancha."
          action={
            <Link
              href="/canchas"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Ver canchas
            </Link>
          }
        />
      ) : (
        <>
          <BookingSection title="Próximas" bookings={upcoming} showActions />
          {past.length > 0 ? (
            <BookingSection title="Historial" bookings={past} showActions={false} />
          ) : null}
        </>
      )}
    </div>
  );
}

type Booking = Awaited<ReturnType<typeof listMyBookings>>[number];

function canCancel(booking: Booking): boolean {
  if (booking.status !== "pending" && booking.status !== "confirmed") return false;
  const startsAt = new Date(booking.startsAt).getTime();
  if (startsAt <= Date.now()) return false;
  if (booking.status === "pending") return true;
  if (booking.venueCancellationHours <= 0) return true;
  return startsAt - Date.now() >= booking.venueCancellationHours * 60 * 60 * 1000;
}

function BookingSection({
  title,
  bookings,
  showActions,
}: {
  title: string;
  bookings: Booking[];
  showActions: boolean;
}) {
  if (bookings.length === 0) {
    return (
      <section className="space-y-2">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <p className="rounded-md border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
          No hay reservas en esta sección.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {bookings.map((booking) => {
          const cancellable = showActions && canCancel(booking);

          return (
            <li key={booking.id}>
              <Card>
                <CardContent className="gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-base font-semibold tracking-tight">
                        {booking.venueName}
                      </p>
                      <p className="flex items-center gap-1.5 text-sm text-muted">
                        <MapPin className="size-3.5 shrink-0" aria-hidden />
                        {booking.courtName}
                        {booking.venueSlug ? (
                          <>
                            {" · "}
                            <Link
                              href={`/canchas/${booking.venueSlug}`}
                              className="text-accent hover:underline"
                            >
                              ver complejo
                            </Link>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">
                        {formatDateTime(booking.startsAt)}
                      </p>
                      <p className="text-xs text-muted">
                        {booking.teamName ? `${booking.teamName} · ` : ""}
                        {formatARS(booking.priceTotal)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/reservas/${booking.id}`}
                        className="inline-flex h-9 items-center rounded-sm px-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
                      >
                        Ver detalle
                      </Link>
                      {cancellable ? <CancelBookingButton bookingId={booking.id} /> : null}
                    </div>
                  </div>

                  {booking.notes ? (
                    <p className="rounded-sm bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">
                      {booking.notes}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
