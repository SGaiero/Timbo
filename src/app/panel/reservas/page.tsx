import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  WEEKDAYS_SHORT,
  argentinaLocalToIso,
  isoToArgentinaInput,
  todayInArgentina,
} from "@/core/utils/datetime";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import { ManualBookingForm } from "@/features/bookings/components/manual-booking-form";
import { RemoveBlackoutButton } from "@/features/bookings/components/remove-blackout-button";
import { VenueAgenda } from "@/features/bookings/components/venue-agenda";
import { VenueBookingActions } from "@/features/bookings/components/venue-booking-actions";
import {
  listVenueBlackoutsBetween,
  listVenueBookingsBetween,
  type VenueBlackout,
  type VenueBookingListItem,
} from "@/features/bookings/data/queries";
import { parseManualBookingNotes } from "@/features/bookings/manual-notes";
import { getVenueById, listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Reservas del complejo" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

function weekdayOf(date: string) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

function startOfWeek(date: string) {
  const offset = (weekdayOf(date) + 6) % 7;
  return addDays(date, -offset);
}

function buildWeek(monday: string) {
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

function dayOverlaps(startsAt: string, endsAt: string, date: string) {
  const start = isoToArgentinaInput(startsAt).slice(0, 10);
  const end = isoToArgentinaInput(endsAt).slice(0, 10);
  return start <= date && end >= date;
}

export default async function PanelBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ venue?: string; date?: string; manual?: string }>;
}) {
  const params = await searchParams;
  const today = todayInArgentina();
  const date = DATE_RE.test(params.date ?? "") ? params.date! : today;

  const venues = await listMyVenues();

  if (venues.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Operación"
          title="Agenda de reservas"
          description="Confirmá, cancelá y seguí la agenda de todas tus canchas."
        />
        <EmptyState
          icon={CalendarDays}
          title="Todavía no tenés complejo"
          description="Creá tu complejo, cargá las canchas y empezá a recibir reservas."
          action={
            <Link
              href="/panel"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Crear complejo
            </Link>
          }
        />
      </div>
    );
  }

  const selected = venues.find((venue) => venue.id === params.venue) ?? venues[0]!;
  const detail = await getVenueById(selected.id);

  if (!detail) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Operación" title="Agenda de reservas" />
        <EmptyState
          icon={CalendarDays}
          title="No pudimos abrir este complejo"
          description="Probá de nuevo o elegí otro complejo."
        />
      </div>
    );
  }

  const monday = startOfWeek(date);
  const week = buildWeek(monday);
  const fromIso = argentinaLocalToIso(`${monday}T00:00`)!;
  const toIso = argentinaLocalToIso(`${addDays(monday, 7)}T00:00`)!;
  const [weekBookings, weekBlackouts] = await Promise.all([
    listVenueBookingsBetween(selected.id, fromIso, toIso),
    listVenueBlackoutsBetween(selected.id, fromIso, toIso),
  ]);

  const dayBookings = weekBookings
    .filter((booking) => dayOverlaps(booking.startsAt, booking.endsAt, date))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const dayBlackouts = weekBlackouts.filter((blackout) =>
    dayOverlaps(blackout.startsAt, blackout.endsAt, date),
  );

  const counts = new Map<string, number>();
  for (const day of week) {
    counts.set(
      day,
      weekBookings.filter((booking) =>
        dayOverlaps(booking.startsAt, booking.endsAt, day),
      ).length,
    );
  }

  const activeCourts = detail.courts.filter((court) => court.isActive);
  const courtNames = new Map(
    (detail?.courts ?? []).map((court) => [court.id, court.name]),
  );
  const previous = addDays(date, -1);
  const next = addDays(date, 1);
  const baseHref = (value: string) =>
    `/panel/reservas?venue=${selected.id}&date=${value}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Agenda de reservas"
        description="Vista por día, con turnos y bloqueos en cada cancha."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {activeCourts.length > 0 && detail.status === "active" ? (
              <Link
                href={`/panel/reservas?venue=${selected.id}&date=${date}&manual=1#reserva-manual`}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
              >
                <CalendarPlus className="size-4" aria-hidden />
                Cargar reserva
              </Link>
            ) : null}
            <Link
              href="/panel/canchas"
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line px-4 text-sm font-semibold transition-colors hover:bg-surface-raised"
            >
              Canchas y tarifas
            </Link>
          </div>
        }
      />

      {venues.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          {venues.map((venue) => (
            <Link
              key={venue.id}
              href={`/panel/reservas?venue=${venue.id}&date=${date}`}
              className={
                venue.id === selected.id
                  ? "inline-flex h-9 items-center rounded-full bg-accent px-3 text-xs font-semibold text-accent-contrast"
                  : "inline-flex h-9 items-center rounded-full border border-line px-3 text-xs font-semibold text-muted transition-colors hover:bg-surface"
              }
            >
              {venue.name}
            </Link>
          ))}
        </div>
      ) : null}

      {activeCourts.length > 0 ? (
        <section id="reserva-manual" className="scroll-mt-20">
          {detail.status === "active" ? (
            <details
              open={params.manual === "1"}
              className="group rounded-lg border border-line bg-surface shadow-card"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 md:px-5">
                <div>
                  <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
                    <CalendarPlus className="size-4 text-accent" aria-hidden />
                    Cargar reserva manual
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    Anotá turnos tomados por WhatsApp, teléfono o mostrador y confirmalos al instante.
                  </p>
                </div>
                <span className="text-sm font-medium text-accent group-open:hidden">
                  Abrir
                </span>
                <span className="hidden text-sm font-medium text-muted group-open:inline">
                  Cerrar
                </span>
              </summary>
              <div className="border-t border-line p-4 md:p-5">
                <ManualBookingForm
                  courts={activeCourts.map((court) => ({
                    id: court.id,
                    name: court.name,
                    format: court.format,
                  }))}
                  defaultDate={date}
                  minDate={today}
                />
              </div>
            </details>
          ) : (
            <p className="rounded-md border border-warning/40 bg-warning-soft px-4 py-3 text-xs text-warning">
              Publicá el complejo desde{" "}
              <Link href="/panel/configuracion" className="font-semibold underline">
                Configuración
              </Link>{" "}
              para habilitar la carga de reservas.
            </p>
          )}
        </section>
      ) : null}

      <Card>
        <CardContent className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link
                href={baseHref(previous)}
                aria-label="Día anterior"
                className="grid size-9 place-items-center rounded-full border border-line text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Link>
              <div className="min-w-44 text-center">
                <p className="text-sm font-semibold tracking-tight">
                  {formatDate(`${date}T12:00:00-03:00`)}
                </p>
                <p className="text-xs text-muted">
                  {dayBookings.length} reserva{dayBookings.length === 1 ? "" : "s"}
                  {date === today ? " · hoy" : ""}
                </p>
              </div>
              <Link
                href={baseHref(next)}
                aria-label="Día siguiente"
                className="grid size-9 place-items-center rounded-full border border-line text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={baseHref(today)}
                className="inline-flex h-9 items-center rounded-md border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
              >
                Hoy
              </Link>
              <form
                action="/panel/reservas"
                className="flex items-center gap-1.5"
              >
                <input type="hidden" name="venue" value={selected.id} />
                <input
                  type="date"
                  name="date"
                  defaultValue={date}
                  aria-label="Ir a una fecha"
                  className="h-9 rounded-md border border-line bg-surface px-2 text-xs text-foreground"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-md bg-surface-raised px-3 text-xs font-semibold"
                >
                  Ir
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {week.map((day) => {
              const active = day === date;
              const count = counts.get(day) ?? 0;
              return (
                <Link
                  key={day}
                  href={baseHref(day)}
                  className={
                    active
                      ? "flex flex-col items-center gap-0.5 rounded-md bg-accent px-1 py-2 text-accent-contrast"
                      : "flex flex-col items-center gap-0.5 rounded-md border border-line px-1 py-2 text-muted transition-colors hover:bg-surface-raised"
                  }
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide">
                    {WEEKDAYS_SHORT[weekdayOf(day)]}
                  </span>
                  <span className="text-base font-bold tabular-nums">
                    {Number(day.slice(8, 10))}
                  </span>
                  <span
                    className={
                      active
                        ? "text-[10px] font-semibold"
                        : count > 0
                          ? "text-[10px] font-semibold text-accent"
                          : "text-[10px] text-muted"
                    }
                  >
                    {count > 0 ? `${count}` : "·"}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-warning-soft ring-1 ring-warning/50" />
              Pendiente
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent-soft ring-1 ring-accent/50" />
              Confirmada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-dashed border-line bg-surface-raised" />
              Bloqueo
            </span>
          </div>

          <VenueAgenda
            date={date}
            weekday={weekdayOf(date)}
            courts={detail.courts}
            bookings={weekBookings}
            blackouts={weekBlackouts}
          />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight">Reservas del día</h2>
          <span className="text-xs text-muted">{selected.name}</span>
        </div>
        {dayBookings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            No hay reservas para este día. Podés moverte con las flechas o el
            calendario.
          </div>
        ) : (
          <ul className="space-y-2">
            {dayBookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </ul>
        )}
      </section>

      {dayBlackouts.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold tracking-tight">
            Horarios bloqueados
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {dayBlackouts.map((blackout) => (
              <BlackoutRow
                key={blackout.id}
                blackout={blackout}
                courtName={courtNames.get(blackout.courtId) ?? "Cancha"}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function BookingRow({ booking }: { booking: VenueBookingListItem }) {
  const started = new Date(booking.startsAt).getTime() <= Date.now();
  const manual = parseManualBookingNotes(booking.notes);
  const contactName = manual?.customerName ?? booking.playerName;
  const contactPhone = manual ? manual.customerPhone : booking.playerPhone;
  const firstName = contactName?.trim().split(/\s+/)[0] ?? "equipo";
  const whatsapp = contactPhone
    ? whatsappLink(
        contactPhone,
        `Hola ${firstName}, te escribo de ${booking.venueName} por la reserva del ${formatDate(booking.startsAt)} a las ${formatTime(booking.startsAt)}.`,
      )
    : null;
  const displayNotes = manual ? manual.extraNotes : booking.notes;

  return (
    <li id={`reserva-${booking.id}`} className="scroll-mt-24">
      <Card>
        <CardContent className="gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">
                  <span className="tabular-nums">
                    {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)}
                  </span>
                  {" · "}
                  {booking.courtName}
                </p>
                {manual ? <Badge tone="neutral">Manual</Badge> : null}
              </div>
              <p className="text-xs text-muted">
                {manual
                  ? manual.customerName
                  : booking.teamName
                    ? booking.teamName
                    : booking.playerName
                      ? booking.playerName
                      : "Reserva personal"}
                {!manual && booking.teamName && booking.playerName
                  ? ` · reservó ${booking.playerName}`
                  : ""}
              </p>
              <p className="text-xs font-semibold tabular-nums text-foreground-secondary">
                {formatARS(booking.priceTotal)}
              </p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          {displayNotes ? (
            <p className="rounded-sm bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">
              {displayNotes}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-2">
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
              >
                <MessageCircle className="size-3.5" aria-hidden />
                WhatsApp
              </a>
            ) : null}
            <VenueBookingActions
              bookingId={booking.id}
              status={booking.status}
              started={started}
            />
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

function BlackoutRow({
  blackout,
  courtName,
}: {
  blackout: VenueBlackout;
  courtName: string;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface-raised text-muted">
          <Lock className="size-3.5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold">
            {courtName} ·{" "}
            <span className="tabular-nums">
              {formatTime(blackout.startsAt)}–{formatTime(blackout.endsAt)}
            </span>
          </p>
          <p className="text-xs text-muted">{blackout.reason ?? "Bloqueo manual"}</p>
        </div>
      </div>
      <RemoveBlackoutButton blackoutId={blackout.id} />
    </li>
  );
}
