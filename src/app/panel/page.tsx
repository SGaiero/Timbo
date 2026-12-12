import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CalendarClock,
  ExternalLink,
  TrendingUp,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge, VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { isoToArgentinaInput, todayInArgentina } from "@/core/utils/datetime";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { listVenueBookings } from "@/features/bookings/data/queries";
import { listCities } from "@/features/profile/data/queries";
import { CreateVenueForm } from "@/features/venues/components/create-venue-form";
import { listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Panel del complejo" };

export default async function PanelPage() {
  const [venues, cities] = await Promise.all([listMyVenues(), listCities()]);
  const bookingLists = await Promise.all(
    venues.map(async (venue) => ({
      venue,
      bookings: await listVenueBookings(venue.id),
    })),
  );

  const today = todayInArgentina();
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
    .slice(0, 5);
  const publishedCount = venues.filter((venue) => venue.status === "active").length;
  const needsSubscription = venues.some(
    (venue) =>
      venue.status === "suspended" ||
      !venue.activeUntil ||
      new Date(venue.activeUntil).getTime() <= now,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Modo complejo"
        title="Agenda del complejo"
        description="Reservas, canchas y tarifas en un solo tablero."
        action={
          <Link
            href="/panel/reservas"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            <CalendarCheck className="size-4" aria-hidden />
            Ver reservas
          </Link>
        }
      />

      {venues.length > 0 && needsSubscription ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning-soft/40 px-4 py-3 text-sm">
          <p className="text-foreground">
            Tenés al menos un complejo sin abono mensual vigente o suspendido.
            Pagá el abono para publicarlo en el catálogo.
          </p>
          <Link
            href="/panel/configuracion"
            className="inline-flex h-9 items-center rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            Ir a Configuración
          </Link>
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Turnos hoy"
          value={todayCount}
          hint={formatDate(new Date())}
          icon={CalendarClock}
        />
        <StatCard
          label="Por confirmar"
          value={pendingCount}
          hint={pendingCount > 0 ? "Requieren tu atención" : "Todo al día"}
          icon={CalendarCheck}
          tone={pendingCount > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Complejos publicados"
          value={`${publishedCount}/${venues.length}`}
          hint={venues.length === 0 ? "Creá el primero" : "Visibles en canchas"}
          icon={Building2}
        />
        <StatCard
          label="Próximos turnos"
          value={nextBookings.length}
          hint="En agenda"
          icon={TrendingUp}
        />
      </section>

      {venues.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="min-w-0 space-y-4">
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold tracking-tight">
                  Próximos turnos
                </h2>
                <Link
                  href="/panel/reservas"
                  className="text-sm font-medium text-accent hover:underline"
                >
                  Ver todos
                </Link>
              </div>
              {nextBookings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-line bg-surface px-4 py-6 text-sm text-muted">
                  No hay reservas próximas cargadas.
                </div>
              ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-card">
                  {nextBookings.map((booking) => (
                    <li
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="w-16 shrink-0 rounded-md bg-surface-sunken px-2 py-1 text-center">
                          <p className="text-sm font-bold tabular-nums">
                            {formatTime(booking.startsAt)}
                          </p>
                          <p className="text-[10px] uppercase tracking-wide text-muted">
                            {formatDate(booking.startsAt)}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {booking.courtName}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {booking.venueName} ·{" "}
                            {booking.teamName ?? booking.playerName ?? "Reserva personal"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatARS(booking.priceTotal)}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold tracking-tight">Tus complejos</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {venues.map((venue) => (
                  <li key={venue.id}>
                    <Card className="flex h-full flex-col">
                      <CardContent className="flex h-full flex-col gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-base font-semibold tracking-tight">
                              {venue.name}
                            </p>
                            <p className="text-xs text-muted">{venue.address}</p>
                          </div>
                          <VenueStatusBadge status={venue.status} />
                        </div>

                        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
                          <Link
                            href="/panel/reservas"
                            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast"
                          >
                            <CalendarCheck className="size-3.5" aria-hidden />
                            {bookingLists
                              .find((entry) => entry.venue.id === venue.id)
                              ?.bookings.filter((booking) => booking.status === "pending")
                              .length ?? 0}{" "}
                            pendientes
                          </Link>
                          <Link
                            href="/panel/canchas"
                            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
                          >
                            Canchas
                            <ArrowRight className="size-3.5" aria-hidden />
                          </Link>
                          {venue.status === "active" ? (
                            <Link
                              href={`/canchas/${venue.slug}`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2 text-xs font-medium text-accent hover:underline"
                            >
                              <ExternalLink className="size-3.5" aria-hidden />
                              Ver publicación
                            </Link>
                          ) : null}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="space-y-4 lg:sticky lg:top-20">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="size-4 text-accent" aria-hidden />
                    Sumar otro complejo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CreateVenueForm cities={cities} />
                </CardContent>
              </Card>
              <p className="text-xs text-muted">
                Para recibir reservas, el complejo debe estar <strong>Publicado</strong> y
                tener al menos una cancha activa con tarifa y franja horaria.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <>
          <EmptyState
            icon={Building2}
            title="Todavía no tenés complejo"
            description="Creá tu complejo, cargá las canchas y publicalo para empezar a recibir reservas."
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-accent" aria-hidden />
                Crear mi complejo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CreateVenueForm cities={cities} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: typeof Building2;
  tone?: "default" | "warning";
}) {
  return (
    <Card className={tone === "warning" ? "border-warning/40 bg-warning-soft/40" : undefined}>
      <CardContent className="gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            {label}
          </span>
          <Icon
            className={
              tone === "warning" ? "size-4 text-warning" : "size-4 text-accent"
            }
            aria-hidden
          />
        </div>
        <p className="font-display text-3xl font-black tracking-tight tabular-nums">
          {value}
        </p>
        <p className="text-xs text-muted">{hint}</p>
      </CardContent>
    </Card>
  );
}
