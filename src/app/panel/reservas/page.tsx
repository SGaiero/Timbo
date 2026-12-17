import {
  CalendarDays,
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
import { ManualBookingDrawer } from "@/features/bookings/components/manual-booking-drawer";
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
        <PageHeader title="Reservas" />
        <EmptyState
          icon={CalendarDays}
          title="Todavía no tenés complejo"
          action={
            <Link
              href="/panel"
              className="inline-flex h-10 items-center rounded-sm bg-accent px-4 text-sm font-semibold text-accent-contrast"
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
        <PageHeader title="Reservas" />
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
    <div className="space-y-5">
      <PageHeader
        title="Reservas"
        action={
          activeCourts.length > 0 && detail.status === "active" ? (
            <ManualBookingDrawer
              courts={activeCourts.map((court) => ({
                id: court.id,
                name: court.name,
                format: court.format,
              }))}
              defaultDate={date}
              minDate={today}
              defaultOpen={params.manual === "1"}
            />
          ) : null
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
                  ? "inline-flex h-8 items-center rounded-full bg-accent px-3 text-xs font-semibold text-accent-contrast"
                  : "inline-flex h-8 items-center rounded-full border border-line px-3 text-xs font-medium text-muted transition-colors hover:bg-surface"
              }
            >
              {venue.name}
            </Link>
          ))}
        </div>
      ) : null}

      {activeCourts.length > 0 && detail.status !== "active" ? (
        <p className="rounded-sm border border-warning/30 bg-warning-soft px-4 py-2.5 text-xs text-warning">
          Completá tarifa y grilla horaria de al menos una cancha desde{" "}
          <Link href="/panel/canchas" className="font-semibold underline">
            Canchas
          </Link>{" "}
          para habilitar reservas manuales.
        </p>
      ) : null}

      <Card>
        <CardContent className="gap-4 p-3.5 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-2 sm:justify-start">
              <Link
                href={baseHref(previous)}
                aria-label="Día anterior"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-sunken text-muted transition-colors hover:bg-surface-raised hover:text-foreground sm:size-8 sm:rounded-sm"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Link>
              <div className="min-w-0 flex-1 text-center sm:min-w-44 sm:flex-none">
                <p className="truncate text-sm font-semibold tracking-tight sm:text-base">
                  {formatDate(`${date}T12:00:00-03:00`)}
                </p>
                <p className="text-[11px] text-muted">
                  {dayBookings.length} reserva{dayBookings.length === 1 ? "" : "s"}
                  {date === today ? " · hoy" : ""}
                </p>
              </div>
              <Link
                href={baseHref(next)}
                aria-label="Día siguiente"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-sunken text-muted transition-colors hover:bg-surface-raised hover:text-foreground sm:size-8 sm:rounded-sm"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={baseHref(today)}
                className={
                  date === today
                    ? "inline-flex h-9 shrink-0 items-center rounded-xl border border-accent/40 bg-accent-soft px-3.5 text-xs font-semibold text-accent sm:h-8 sm:rounded-sm sm:px-3"
                    : "inline-flex h-9 shrink-0 items-center rounded-xl border border-line bg-surface-sunken px-3.5 text-xs font-medium transition-colors hover:bg-surface-raised sm:h-8 sm:rounded-sm sm:px-3"
                }
              >
                Hoy
              </Link>
              <form
                action="/panel/reservas"
                className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none"
              >
                <input type="hidden" name="venue" value={selected.id} />
                <input
                  type="date"
                  name="date"
                  defaultValue={date}
                  aria-label="Ir a una fecha"
                  className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-surface-sunken px-2.5 text-sm text-foreground sm:h-8 sm:flex-none sm:rounded-sm sm:px-2 sm:text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 shrink-0 items-center rounded-xl border border-line bg-surface-raised px-3.5 text-xs font-medium transition-colors hover:border-line-strong sm:h-8 sm:rounded-sm sm:px-3"
                >
                  Ir
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {week.map((day) => {
              const active = day === date;
              const isToday = day === today;
              const count = counts.get(day) ?? 0;
              return (
                <Link
                  key={day}
                  href={baseHref(day)}
                  className={
                    active
                      ? "flex flex-col items-center gap-0.5 rounded-xl bg-accent px-1 py-2 text-accent-contrast shadow-sm sm:rounded-sm"
                      : isToday
                        ? "flex flex-col items-center gap-0.5 rounded-xl border border-accent/50 bg-accent-soft/50 px-1 py-2 text-foreground transition-colors sm:rounded-sm"
                        : "flex flex-col items-center gap-0.5 rounded-xl border border-line/80 bg-surface-sunken/50 px-1 py-2 text-muted transition-colors hover:border-line-strong hover:text-foreground sm:rounded-sm"
                  }
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                    {WEEKDAYS_SHORT[weekdayOf(day)]?.slice(0, 2)}
                  </span>
                  <span className="text-sm font-bold tabular-nums leading-tight">
                    {Number(day.slice(8, 10))}
                  </span>
                  <span
                    className={
                      active
                        ? "mt-0.5 text-[10px] font-semibold leading-none"
                        : count > 0
                          ? "mt-0.5 text-[10px] font-semibold leading-none text-accent"
                          : "mt-0.5 text-[10px] leading-none text-muted/60"
                    }
                  >
                    {count > 0 ? `${count}` : "·"}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-0.5 text-[11px] text-muted [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span className="size-2 rounded-full bg-info" />
              50% · Rival
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span className="size-2 rounded-full bg-warning" />
              Pendiente
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" />
              Confirmada
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span className="size-2 rounded-full border border-dashed border-muted" />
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
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Reservas del día
          </h2>
          <span className="text-xs text-muted">{selected.name}</span>
        </div>

        {dayBookings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-surface/50 px-4 py-8 text-center text-xs text-muted">
            No hay reservas para este día. Podés moverte con las flechas o cargar una reserva manual.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            <ul className="divide-y divide-line">
              {dayBookings.map((booking) => (
                <BookingRow key={booking.id} booking={booking} />
              ))}
            </ul>
          </div>
        )}
      </section>

      {dayBlackouts.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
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

  const mpPaid = booking.paidAmount ?? 0;
  const venuePaid = booking.venuePaidAmount ?? 0;
  const remainingBalance = Math.max(0, booking.priceTotal - mpPaid - venuePaid);
  const isPaidDepositOnly =
    booking.paymentStatus === "approved" && mpPaid > 0 && mpPaid < booking.priceTotal;
  const canMarkVenuePaid =
    ["confirmed", "completed"].includes(booking.status) &&
    booking.priceTotal > 0 &&
    remainingBalance > 0;

  return (
    <li
      id={`reserva-${booking.id}`}
      className="scroll-mt-24 px-4 py-3.5 transition-colors hover:bg-surface-raised/40"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)}
            </span>
            <span className="text-xs text-muted">·</span>
            <span className="text-sm font-medium text-foreground-secondary">
              {booking.courtName}
            </span>
            <BookingStatusBadge status={booking.status} />
            {isPaidDepositOnly ? (
              <Badge tone="info">Seña MP ({formatARS(mpPaid)})</Badge>
            ) : booking.paymentStatus === "approved" ? (
              <Badge tone="success">Pagado MP</Badge>
            ) : booking.paymentStatus === "partial" &&
              booking.status === "pending" ? (
              <Badge tone="info">50% pago · Esperando rival</Badge>
            ) : booking.paymentStatus === "pending" &&
              booking.status === "pending" ? (
              <Badge tone="warning">Pago pendiente</Badge>
            ) : null}
            {booking.venuePaidAt && venuePaid > 0 ? (
              <Badge tone="success">Cobrado cancha ({formatARS(venuePaid)})</Badge>
            ) : null}
            {booking.seriesId ? <Badge tone="info">Fijo</Badge> : null}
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
            {" · "}
            <span className="font-semibold tabular-nums text-foreground-secondary">
              {formatARS(booking.priceTotal)}
            </span>
            {canMarkVenuePaid && isPaidDepositOnly ? (
              <span className="ml-1 text-warning">
                (resta {formatARS(remainingBalance)} en cancha)
              </span>
            ) : null}
          </p>

          {displayNotes ? (
            <p className="text-xs text-muted/90 italic">{displayNotes}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-2.5 text-xs font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              <MessageCircle className="size-3.5" aria-hidden />
              WhatsApp
            </a>
          ) : null}
          <VenueBookingActions
            bookingId={booking.id}
            status={booking.status}
            started={started}
            seriesId={booking.seriesId}
            canMarkVenuePaid={canMarkVenuePaid}
            remainingBalance={remainingBalance}
          />
        </div>
      </div>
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
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-sm bg-surface-raised text-muted">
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
