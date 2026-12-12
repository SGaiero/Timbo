import { Lock } from "lucide-react";
import { isoToArgentinaInput } from "@/core/utils/datetime";
import { formatTime } from "@/core/utils/format";
import { cn } from "@/core/utils/cn";
import type { VenueBlackout, VenueBookingListItem } from "@/features/bookings/data/queries";
import { parseManualBookingNotes } from "@/features/bookings/manual-notes";
import type { VenueCourt } from "@/features/venues/data/queries";

const SLOT_MINUTES = 30;

function minutesInArgentina(iso: string) {
  const local = isoToArgentinaInput(iso);
  const [hours, minutes] = local.slice(11, 16).split(":").map(Number) as [
    number,
    number,
  ];
  return hours * 60 + minutes;
}

function localDate(iso: string) {
  return isoToArgentinaInput(iso).slice(0, 10);
}

function clampToDay(iso: string, date: string) {
  const value = localDate(iso);
  if (value < date) return 0;
  if (value > date) return 24 * 60;
  return minutesInArgentina(iso);
}

function overlapsDay(startsAt: string, endsAt: string, date: string) {
  const start = localDate(startsAt);
  const end = localDate(endsAt);
  return start <= date && end >= date;
}

function availabilityRange(courts: VenueCourt[], weekday: number) {
  let start = 7 * 60;
  let end = 24 * 60;
  let found = false;

  for (const court of courts) {
    for (const slot of court.availability) {
      if (slot.weekday !== weekday) continue;
      const [openH, openM] = slot.opensAt
        .slice(0, 5)
        .split(":")
        .map(Number) as [number, number];
      const [closeH, closeM] = slot.closesAt
        .slice(0, 5)
        .split(":")
        .map(Number) as [number, number];
      const open = openH * 60 + openM;
      const close = closeH * 60 + closeM;
      start = found ? Math.min(start, open) : open;
      end = found ? Math.max(end, close) : close;
      found = true;
    }
  }

  return { start, end };
}

const statusStyles: Record<string, string> = {
  pending: "border-warning/50 bg-warning-soft text-warning",
  confirmed: "border-accent/50 bg-accent-soft text-accent",
  completed: "border-line bg-surface-raised text-foreground-secondary",
  cancelled: "border-line bg-surface-raised text-muted line-through",
  no_show: "border-line bg-surface-raised text-muted line-through",
  expired: "border-line bg-surface-raised text-muted line-through",
};

export function VenueAgenda({
  date,
  weekday,
  courts,
  bookings,
  blackouts,
}: {
  date: string;
  weekday: number;
  courts: VenueCourt[];
  bookings: VenueBookingListItem[];
  blackouts: VenueBlackout[];
}) {
  if (courts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
        Cargá al menos una cancha para ver la agenda.
      </div>
    );
  }

  const base = availabilityRange(courts, weekday);
  const blocks = [...bookings, ...blackouts];
  let startMin = Math.min(
    base.start,
    ...blocks.map((block) => clampToDay(block.startsAt, date)),
  );
  let endMin = Math.max(
    base.end,
    ...blocks.map((block) => clampToDay(block.endsAt, date)),
  );

  startMin = Math.max(0, Math.floor(startMin / SLOT_MINUTES) * SLOT_MINUTES);
  endMin = Math.min(24 * 60, Math.ceil(endMin / SLOT_MINUTES) * SLOT_MINUTES);
  if (endMin - startMin < 6 * 60) endMin = Math.min(24 * 60, startMin + 6 * 60);

  const rows = Math.max(1, (endMin - startMin) / SLOT_MINUTES);
  const columnWidth = 160;
  const columns = `3.25rem repeat(${courts.length}, minmax(${columnWidth}px, 1fr))`;
  const courtIndex = new Map(courts.map((court, index) => [court.id, index]));

  const hours: number[] = [];
  for (let hour = Math.ceil(startMin / 60) * 60; hour <= endMin; hour += 60) {
    hours.push(hour);
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <div style={{ minWidth: 52 + courts.length * columnWidth }}>
        <div
          className="grid border-b border-line bg-surface-sunken"
          style={{ gridTemplateColumns: columns }}
        >
          <div className="px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Hora
          </div>
          {courts.map((court) => (
            <div
              key={court.id}
              className="truncate border-l border-line px-2 py-2 text-xs font-semibold"
            >
              {court.name}
            </div>
          ))}
        </div>

        <div
          className="grid"
          style={{
            gridTemplateColumns: columns,
            gridTemplateRows: `repeat(${rows}, 1.5rem)`,
          }}
        >
          {hours.map((hour) => (
            <div
              key={hour}
              style={{
                gridColumn: 1,
                gridRow: (hour - startMin) / SLOT_MINUTES + 1,
              }}
              className="pr-2 text-right text-[11px] font-medium tabular-nums text-muted"
            >
              <span className="-mt-2 inline-block bg-surface px-1">
                {String(Math.floor(hour / 60)).padStart(2, "0")}:00
              </span>
            </div>
          ))}

          {courts.map((court, ci) =>
            Array.from({ length: rows }).map((_, ri) => (
              <div
                key={`${court.id}-${ri}`}
                style={{ gridColumn: ci + 2, gridRow: ri + 1 }}
                className={cn(
                  "border-b border-l border-line/50",
                  (startMin + ri * SLOT_MINUTES) % 60 === 0 && "border-b-line",
                )}
              />
            )),
          )}

          {blackouts
            .filter((blackout) =>
              overlapsDay(blackout.startsAt, blackout.endsAt, date),
            )
            .map((blackout) => {
              const ci = courtIndex.get(blackout.courtId);
              if (ci === undefined) return null;
              const start = clampToDay(blackout.startsAt, date);
              const end = clampToDay(blackout.endsAt, date);
              if (end <= start) return null;
              return (
                <div
                  key={`blackout-${blackout.id}`}
                  style={{
                    gridColumn: ci + 2,
                    gridRow: `${(start - startMin) / SLOT_MINUTES + 1} / ${
                      (end - startMin) / SLOT_MINUTES + 1
                    }`,
                    backgroundImage:
                      "repeating-linear-gradient(135deg, color-mix(in srgb, var(--text-muted) 14%, transparent) 0 6px, transparent 6px 12px)",
                  }}
                  className="m-0.5 flex min-h-0 flex-col justify-center rounded-sm border border-dashed border-line px-1.5 py-0.5 text-[10px] text-muted"
                >
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Lock className="size-2.5" aria-hidden />
                    Bloqueo
                  </span>
                  {blackout.reason ? <span className="truncate">{blackout.reason}</span> : null}
                </div>
              );
            })}

          {bookings
            .filter((booking) =>
              overlapsDay(booking.startsAt, booking.endsAt, date),
            )
            .map((booking) => {
              const ci = courtIndex.get(booking.courtId);
              if (ci === undefined) return null;
              const start = clampToDay(booking.startsAt, date);
              const end = clampToDay(booking.endsAt, date);
              if (end <= start) return null;
              const manual = parseManualBookingNotes(booking.notes);
              const label =
                manual?.customerName ??
                booking.teamName ??
                booking.playerName ??
                "Reserva personal";
              return (
                <a
                  key={booking.id}
                  href={`#reserva-${booking.id}`}
                  style={{
                    gridColumn: ci + 2,
                    gridRow: `${(start - startMin) / SLOT_MINUTES + 1} / ${
                      (end - startMin) / SLOT_MINUTES + 1
                    }`,
                  }}
                  className={cn(
                    "m-0.5 flex min-h-0 flex-col overflow-hidden rounded-sm border px-1.5 py-0.5 text-[10px] leading-tight transition-opacity hover:opacity-80",
                    statusStyles[booking.status] ?? statusStyles.confirmed,
                  )}
                  title={`${label} · ${formatTime(booking.startsAt)}–${formatTime(booking.endsAt)}`}
                >
                  <span className="font-semibold tabular-nums">
                    {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)}
                  </span>
                  <span className="truncate">{label}</span>
                </a>
              );
            })}
        </div>
      </div>
    </div>
  );
}
