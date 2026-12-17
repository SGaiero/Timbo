"use client";

import { Columns3, LayoutList, Lock } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/core/utils/cn";
import { isoToArgentinaInput } from "@/core/utils/datetime";
import { formatTime } from "@/core/utils/format";
import type {
  VenueBlackout,
  VenueBookingListItem,
} from "@/features/bookings/data/queries";
import { parseManualBookingNotes } from "@/features/bookings/manual-notes";
import type { VenueCourt } from "@/features/venues/data/queries";

const SLOT_MINUTES = 30;

const FORMAT_LABELS: Record<VenueCourt["format"], string> = {
  f5: "F5",
  f7: "F7",
  f8: "F8",
  f11: "F11",
};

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
  partial: "border-info/50 bg-info-soft text-info",
  pending: "border-warning/50 bg-warning-soft text-warning",
  confirmed: "border-accent/50 bg-accent-soft text-accent",
  completed: "border-line bg-surface-raised text-foreground-secondary",
  cancelled: "border-line bg-surface-raised text-muted line-through",
  no_show: "border-line bg-surface-raised text-muted line-through",
  expired: "border-line bg-surface-raised text-muted line-through",
};

function isWaitingRivalSplit(booking: VenueBookingListItem) {
  return booking.status === "pending" && booking.paymentStatus === "partial";
}

function bookingStyle(booking: VenueBookingListItem) {
  if (isWaitingRivalSplit(booking)) return statusStyles.partial;
  return statusStyles[booking.status] ?? statusStyles.confirmed;
}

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
  const dayBookings = useMemo(
    () =>
      bookings
        .filter((booking) => overlapsDay(booking.startsAt, booking.endsAt, date))
        .sort(
          (a, b) =>
            new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
        ),
    [bookings, date],
  );

  const dayBlackouts = useMemo(
    () =>
      blackouts.filter((blackout) =>
        overlapsDay(blackout.startsAt, blackout.endsAt, date),
      ),
    [blackouts, date],
  );

  const availableCourts = useMemo(() => {
    const busyCourtIds = new Set([
      ...dayBookings.map((b) => b.courtId),
      ...dayBlackouts.map((b) => b.courtId),
    ]);
    return courts.filter((court) => court.isActive || busyCourtIds.has(court.id));
  }, [courts, dayBookings, dayBlackouts]);

  const [selectedCourtId, setSelectedCourtId] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">(() =>
    availableCourts.length >= 6 ? "list" : "grid",
  );
  const [userPickedView, setUserPickedView] = useState(false);

  useEffect(() => {
    if (userPickedView) return;
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setViewMode("list");
    }
  }, [userPickedView]);

  if (availableCourts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
        Cargá al menos una cancha para ver la agenda.
      </div>
    );
  }

  const effectiveCourtId = availableCourts.some((c) => c.id === selectedCourtId)
    ? selectedCourtId
    : "all";

  const visibleCourts =
    effectiveCourtId === "all"
      ? availableCourts
      : availableCourts.filter((c) => c.id === effectiveCourtId);

  const bookingCountByCourt = new Map<string, number>();
  for (const booking of dayBookings) {
    bookingCountByCourt.set(
      booking.courtId,
      (bookingCountByCourt.get(booking.courtId) ?? 0) + 1,
    );
  }

  const base = availabilityRange(visibleCourts, weekday);
  const blocks = [...dayBookings, ...dayBlackouts];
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
  const columnWidth = visibleCourts.length === 1 ? 260 : 152;
  const columns = `3.25rem repeat(${visibleCourts.length}, minmax(${columnWidth}px, 1fr))`;
  const courtIndex = new Map(
    visibleCourts.map((court, index) => [court.id, index]),
  );

  const hours: number[] = [];
  for (let hour = Math.ceil(startMin / 60) * 60; hour <= endMin; hour += 60) {
    hours.push(hour);
  }

  return (
    <div className="space-y-3">
      {availableCourts.length > 1 ? (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedCourtId("all")}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-medium transition-colors",
                effectiveCourtId === "all"
                  ? "bg-accent text-accent-contrast"
                  : "border border-line bg-surface-sunken text-muted hover:text-foreground",
              )}
            >
              Todas ({availableCourts.length})
            </button>
            {availableCourts.map((court) => {
              const count = bookingCountByCourt.get(court.id) ?? 0;
              const active = effectiveCourtId === court.id;
              return (
                <button
                  key={court.id}
                  type="button"
                  onClick={() => setSelectedCourtId(court.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                    active
                      ? "bg-accent text-accent-contrast"
                      : "border border-line bg-surface-sunken text-muted hover:text-foreground",
                  )}
                >
                  <span>{court.name}</span>
                  <span className="opacity-65">{FORMAT_LABELS[court.format]}</span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
                        active
                          ? "bg-accent-contrast/15 text-accent-contrast"
                          : "bg-surface-raised text-foreground-secondary",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Modo de vista"
            className="inline-flex w-fit shrink-0 rounded-full border border-line bg-surface-sunken p-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setUserPickedView(true);
                setViewMode("list");
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors",
                viewMode === "list"
                  ? "bg-surface-raised text-foreground"
                  : "text-muted hover:text-foreground",
              )}
            >
              <LayoutList className="size-3" aria-hidden />
              Lista
            </button>
            <button
              type="button"
              onClick={() => {
                setUserPickedView(true);
                setViewMode("grid");
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-surface-raised text-foreground"
                  : "text-muted hover:text-foreground",
              )}
            >
              <Columns3 className="size-3" aria-hidden />
              Grilla
            </button>
          </div>
        </div>
      ) : null}

      {viewMode === "list" && availableCourts.length > 1 ? (
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {visibleCourts.map((court) => {
            const courtBookings = dayBookings.filter(
              (b) => b.courtId === court.id,
            );
            const courtBlackouts = dayBlackouts.filter(
              (b) => b.courtId === court.id,
            );
            return (
              <div
                key={court.id}
                className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-44">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {court.name}
                  </span>
                  <span className="rounded bg-surface-raised px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {FORMAT_LABELS[court.format]}
                  </span>
                </div>

                {courtBookings.length === 0 && courtBlackouts.length === 0 ? (
                  <p className="text-xs text-muted">Sin turnos cargados.</p>
                ) : (
                  <div className="flex flex-1 flex-wrap items-center gap-1.5">
                    {courtBookings.map((booking) => {
                      const manual = parseManualBookingNotes(booking.notes);
                      const label =
                        manual?.customerName ??
                        booking.teamName ??
                        booking.playerName ??
                        "Reserva";
                      const waitingRival = isWaitingRivalSplit(booking);
                      return (
                        <a
                          key={booking.id}
                          href={`#reserva-${booking.id}`}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] leading-none transition-opacity hover:opacity-80",
                            bookingStyle(booking),
                          )}
                        >
                          <span className="font-semibold tabular-nums">
                            {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)}
                          </span>
                          <span className="max-w-32 truncate">
                            {label}
                            {waitingRival ? " · 50%" : ""}
                          </span>
                        </a>
                      );
                    })}
                    {courtBlackouts.map((blackout) => (
                      <span
                        key={blackout.id}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[11px] text-muted"
                      >
                        <Lock className="size-2.5" aria-hidden />
                        <span className="tabular-nums">
                          {formatTime(blackout.startsAt)}–{formatTime(blackout.endsAt)}
                        </span>
                        {blackout.reason ? (
                          <span className="max-w-28 truncate">· {blackout.reason}</span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <div style={{ minWidth: 52 + visibleCourts.length * columnWidth }}>
            <div
              className="grid border-b border-line bg-surface-sunken"
              style={{ gridTemplateColumns: columns }}
            >
              <div className="sticky left-0 z-10 bg-surface-sunken px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Hora
              </div>
              {visibleCourts.map((court) => (
                <div
                  key={court.id}
                  className="flex items-center justify-between gap-1.5 truncate border-l border-line px-2.5 py-2 text-xs font-semibold"
                >
                  <span className="truncate">{court.name}</span>
                  <span className="shrink-0 text-[10px] font-medium text-muted">
                    {FORMAT_LABELS[court.format]}
                  </span>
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
                  className="sticky left-0 z-10 bg-surface pr-2 text-right text-[11px] font-medium tabular-nums text-muted"
                >
                  <span className="-mt-2 inline-block bg-surface px-1">
                    {String(Math.floor(hour / 60)).padStart(2, "0")}:00
                  </span>
                </div>
              ))}

              {visibleCourts.map((court, ci) =>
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

              {dayBlackouts.map((blackout) => {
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
                    {blackout.reason ? (
                      <span className="truncate">{blackout.reason}</span>
                    ) : null}
                  </div>
                );
              })}

              {dayBookings.map((booking) => {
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
                const waitingRival = isWaitingRivalSplit(booking);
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
                      bookingStyle(booking),
                    )}
                    title={`${label}${waitingRival ? " · 50% pago (esperando rival)" : ""} · ${formatTime(booking.startsAt)}–${formatTime(booking.endsAt)}`}
                  >
                    <span className="font-semibold tabular-nums">
                      {formatTime(booking.startsAt)}–{formatTime(booking.endsAt)}
                      {waitingRival ? " · 50%" : ""}
                    </span>
                    <span className="truncate">{label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
