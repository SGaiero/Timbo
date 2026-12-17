import { CalendarDays, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/domain/status-badge";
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
          action={
            <Link
              href="/login?next=/reservas"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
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
  const HISTORY_BOOKING_STATUSES = new Set([
    "cancelled",
    "expired",
    "completed",
    "no_show",
  ]);
  const isHistoryBooking = (booking: (typeof bookings)[number]) =>
    HISTORY_BOOKING_STATUSES.has(booking.status) ||
    new Date(booking.endsAt).getTime() < now;

  const upcoming = bookings
    .filter((booking) => !isHistoryBooking(booking))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const past = bookings
    .filter((booking) => isHistoryBooking(booking))
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis reservas"
        description={`${upcoming.length} próxima${upcoming.length === 1 ? "" : "s"} · ${past.length} en historial`}
        action={
          <Link
            href="/canchas"
            className="inline-flex h-8 items-center rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Reservar cancha
          </Link>
        }
      />

      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Sin reservas"
          action={
            <Link
              href="/canchas"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
            >
              Ver canchas
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <BookingSection title="Próximas" bookings={upcoming} showActions />
          {past.length > 0 ? (
            <BookingSection title="Historial" bookings={past} showActions={false} />
          ) : null}
        </div>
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
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
          {title} ({bookings.length})
        </span>
      </div>

      {bookings.length === 0 ? (
        <p className="px-3.5 py-6 text-center text-xs text-muted">
          No hay reservas en esta sección.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {bookings.map((booking) => {
            const cancellable = showActions && canCancel(booking);

            return (
              <li
                key={booking.id}
                className="flex flex-col gap-2 px-3.5 py-3 transition-colors hover:bg-surface-raised/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/reservas/${booking.id}`}
                      className="text-[13px] font-medium text-foreground hover:text-accent"
                    >
                      {booking.venueName}
                    </Link>
                    <span className="text-xs text-muted">· {booking.courtName}</span>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className="text-xs tabular-nums text-muted">
                    {formatDateTime(booking.startsAt)}
                    {booking.teamName ? ` · ${booking.teamName}` : ""}
                    {booking.notes ? ` · ${booking.notes}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-xs font-medium tabular-nums text-foreground-secondary">
                    {formatARS(booking.priceTotal)}
                  </span>
                  {cancellable ? <CancelBookingButton bookingId={booking.id} /> : null}
                  <Link
                    href={`/reservas/${booking.id}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface"
                  >
                    Detalle
                    <ChevronRight className="size-3 text-muted" aria-hidden />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
