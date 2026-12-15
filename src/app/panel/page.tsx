import { ArrowUpRight, Building2, CalendarCheck, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { isoToArgentinaInput, todayInArgentina } from "@/core/utils/datetime";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { listVenueBookings } from "@/features/bookings/data/queries";
import { listCities } from "@/features/profile/data/queries";
import { CreateVenueForm } from "@/features/venues/components/create-venue-form";
import { VenuePublishChecklist } from "@/features/venues/components/venue-publish-checklist";
import {
  getVenueById,
  listMyVenues,
  type VenueDetail,
} from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Panel del complejo" };

export default async function PanelPage() {
  const [venues, cities] = await Promise.all([listMyVenues(), listCities()]);
  const [venueDetails, bookingLists] = await Promise.all([
    Promise.all(venues.map((venue) => getVenueById(venue.id))).then((list) =>
      list.filter((v): v is VenueDetail => v !== null),
    ),
    Promise.all(
      venues.map(async (venue) => ({
        venue,
        bookings: await listVenueBookings(venue.id),
      })),
    ),
  ]);

  const today = todayInArgentina();
  const currentMonth = today.slice(0, 7);
  const now = Date.now();
  const allBookings = bookingLists.flatMap((entry) =>
    entry.bookings.map((booking) => ({ ...booking, venueName: entry.venue.name })),
  );
  const pendingCount = allBookings.filter(
    (booking) => booking.status === "pending",
  ).length;
  const todayCount = allBookings.filter(
    (booking) =>
      isoToArgentinaInput(booking.startsAt).slice(0, 10) === today &&
      ["pending", "confirmed"].includes(booking.status),
  ).length;
  const nextBookings = allBookings
    .filter(
      (booking) =>
        ["pending", "confirmed"].includes(booking.status) &&
        new Date(booking.startsAt).getTime() >= now,
    )
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 8);

  let todayMp = 0;
  let todayVenue = 0;
  let monthMp = 0;
  let monthVenue = 0;
  let pendingCollection = 0;

  for (const booking of allBookings) {
    if (booking.status === "cancelled" || booking.status === "expired") continue;

    const slotDay = isoToArgentinaInput(booking.startsAt).slice(0, 10);
    const slotMonth = slotDay.slice(0, 7);
    const mpPaid = booking.paidAmount ?? 0;
    const venuePaid = booking.venuePaidAmount ?? 0;

    if (slotDay === today) {
      todayMp += mpPaid;
      todayVenue += venuePaid;
    }
    if (slotMonth === currentMonth) {
      monthMp += mpPaid;
      monthVenue += venuePaid;
    }
    if (["confirmed", "completed"].includes(booking.status) && booking.priceTotal > 0) {
      const rest = Math.max(0, booking.priceTotal - mpPaid - venuePaid);
      pendingCollection += rest;
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agenda"
        action={
          <Link
            href="/panel/reservas"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            <CalendarCheck className="size-3.5" aria-hidden />
            Ver calendario
          </Link>
        }
      />

      {venueDetails.map((venue) => (
        <VenuePublishChecklist key={venue.id} venue={venue} />
      ))}

      {venues.length > 0 ? (
        <>
          {pendingCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning-soft/60 px-3.5 py-2.5 text-xs">
              <span className="text-warning">
                Tenés{" "}
                <strong className="font-semibold tabular-nums">
                  {pendingCount}
                </strong>{" "}
                {pendingCount === 1
                  ? "reserva pendiente de confirmación."
                  : "reservas pendientes de confirmación."}
              </span>
              <Link
                href="/panel/reservas"
                className="font-semibold text-warning underline-offset-2 hover:underline"
              >
                Revisar turnos
              </Link>
            </div>
          ) : null}

          <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-lg border border-line bg-surface">
            <MetricCell label="Turnos hoy" value={todayCount} />
            <MetricCell
              label="Pendientes"
              value={pendingCount}
              highlight={pendingCount > 0}
            />
            <MetricCell label="Próximos" value={nextBookings.length} />
          </div>

          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Caja (Mercado Pago + En cancha)
              </span>
              <Link
                href="/panel/reservas"
                className="text-xs font-medium text-muted transition-colors hover:text-foreground"
              >
                Registrar cobros
              </Link>
            </div>
            <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Cobrado hoy
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                  {formatARS(todayMp + todayVenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                  MP {formatARS(todayMp)} · Cancha {formatARS(todayVenue)}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Cobrado este mes
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                  {formatARS(monthMp + monthVenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                  MP {formatARS(monthMp)} · Cancha {formatARS(monthVenue)}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Por cobrar en cancha
                </p>
                <p
                  className={`mt-1 text-lg font-semibold tabular-nums ${
                    pendingCollection > 0 ? "text-warning" : "text-foreground"
                  }`}
                >
                  {formatARS(pendingCollection)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Turnos confirmados con saldo pendiente
                </p>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Próximos turnos ({nextBookings.length})
              </span>
              <Link
                href="/panel/reservas"
                className="text-xs font-medium text-muted transition-colors hover:text-foreground"
              >
                Ver todos
              </Link>
            </div>
            {nextBookings.length === 0 ? (
              <p className="px-3.5 py-8 text-center text-xs text-muted">
                No hay turnos próximos todavía.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {nextBookings.map((booking) => (
                  <li
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="w-20 shrink-0">
                        <p className="text-[13px] font-semibold tabular-nums text-foreground">
                          {formatTime(booking.startsAt)}
                        </p>
                        <p className="text-[11px] text-muted">
                          {formatDate(booking.startsAt)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {booking.courtName}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {venues.length > 1 ? `${booking.venueName} · ` : ""}
                          {booking.teamName ?? booking.playerName ?? "Reserva"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-medium tabular-nums text-foreground-secondary">
                        {formatARS(booking.priceTotal)}
                      </span>
                      {booking.status === "pending" &&
                      booking.paymentStatus === "partial" ? (
                        <Badge tone="info">50% · Rival</Badge>
                      ) : (
                        <BookingStatusBadge status={booking.status} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                {venues.length > 1 ? `Complejos (${venues.length})` : "Complejo"}
              </span>
            </div>
            <ul className="divide-y divide-line">
              {venues.map((venue) => (
                <li
                  key={venue.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {venue.name}
                    </span>
                    <VenueStatusBadge status={venue.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                    <Link
                      href="/panel/canchas"
                      className="text-muted transition-colors hover:text-foreground"
                    >
                      Canchas
                    </Link>
                    <Link
                      href="/panel/abono"
                      className="text-muted transition-colors hover:text-foreground"
                    >
                      Cobros
                    </Link>
                    <Link
                      href="/panel/configuracion"
                      className="text-muted transition-colors hover:text-foreground"
                    >
                      Configuración
                    </Link>
                    {venue.status === "active" ? (
                      <Link
                        href={`/canchas/${venue.slug}`}
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        Publicación
                        <ArrowUpRight className="size-3.5" aria-hidden />
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <details className="pt-1">
            <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground">
              <Plus className="size-3.5" aria-hidden />
              Agregar otro complejo
            </summary>
            <div className="mt-4 max-w-xl rounded-lg border border-line bg-surface p-4">
              <CreateVenueForm cities={cities} />
            </div>
          </details>
        </>
      ) : (
        <div className="space-y-6">
          <EmptyState
            icon={Building2}
            title="Todavía no tenés complejo"
          />
          <section className="max-w-xl space-y-4 border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-foreground">
              Crear complejo
            </h2>
            <CreateVenueForm cities={cities} />
          </section>
        </div>
      )}
    </div>
  );
}

function MetricCell({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <p
        className={`mt-1 text-xl font-semibold tabular-nums md:text-2xl ${
          highlight ? "text-warning" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
