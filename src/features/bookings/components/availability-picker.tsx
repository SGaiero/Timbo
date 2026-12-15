"use client";

import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { createBooking, fetchAvailableSlots, type Slot } from "@/features/bookings/actions";

type TeamOption = { id: string; name: string };

type Props = {
  courtId: string;
  courtName: string;
  venueName: string;
  venueSlug: string;
  mpConnected?: boolean;
  depositPercent?: number;
  teams: TeamOption[];
  isAuthed: boolean;
  defaultDate: string;
};

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function parseYmd(ymd: string): { year: number; month: number; day: number } {
  const [y, m, d] = ymd.split("-").map(Number);
  return {
    year: y || 2026,
    month: (m || 1) - 1,
    day: d || 1,
  };
}

function toYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function AvailabilityPicker({
  courtId,
  courtName,
  venueName,
  venueSlug,
  mpConnected = false,
  depositPercent = 100,
  teams,
  isAuthed,
  defaultDate,
}: Props) {
  const router = useRouter();
  const [date, setDate] = useState(defaultDate);
  const initial = parseYmd(defaultDate);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<Slot | null>(null);
  const [teamId, setTeamId] = useState("");
  const [splitWithRival, setSplitWithRival] = useState(false);
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setSelected(null);

    fetchAvailableSlots(courtId, date).then((result) => {
      if (!active) return;
      if (result.ok) {
        setSlots(result.data);
      } else {
        setSlots([]);
        setLoadError(result.error);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [courtId, date]);

  const calendarCells = useMemo(() => {
    const firstWeekday = (new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<{ day: number; ymd: string } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, ymd: toYmd(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const minMonth = parseYmd(defaultDate);
  const canGoPrevMonth =
    viewYear > minMonth.year ||
    (viewYear === minMonth.year && viewMonth > minMonth.month);

  function goPrevMonth() {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const duration = useMemo(() => {
    if (!selected) return 0;
    return Math.round(
      (new Date(selected.end).getTime() - new Date(selected.start).getTime()) / 60000,
    );
  }, [selected]);

  async function handleReserve() {
    if (!selected) return;
    setPending(true);
    setMessage(null);

    const isSplit = Boolean(teamId && splitWithRival && mpConnected);
    const result = await createBooking({
      courtId,
      startsAt: selected.start,
      endsAt: selected.end,
      ...(teamId ? { teamId } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(isSplit ? { splitWithRival: true } : {}),
    });

    if (!result.ok) {
      setPending(false);
      setMessage({ tone: "error", text: result.error });
      return;
    }

    if (result.data.checkoutUrl) {
      window.location.href = result.data.checkoutUrl;
      return;
    }

    setPending(false);
    setSlots((current) =>
      current.filter((slot) => slot.start !== selected.start || slot.end !== selected.end),
    );
    setSelected(null);
    setNotes("");
    setMessage({
      tone: "ok",
      text: isSplit
        ? "Turno apartado para partido 50/50. Publicalo en Buscar partido: cuando ambos equipos paguen su mitad, se confirma la reserva."
        : result.data.booking.status === "pending"
          ? "Reserva tomada. El complejo la confirma y te avisamos."
          : "¡Reserva confirmada! Te esperamos en la cancha.",
    });
    router.refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)_280px] lg:items-stretch">
      <div className="flex flex-col rounded-md border border-line bg-surface-sunken/50 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrevMonth}
              disabled={!canGoPrevMonth}
              aria-label="Mes anterior"
              className="grid size-6 place-items-center rounded border border-line text-muted transition-colors hover:bg-surface-raised hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Mes siguiente"
              className="grid size-6 place-items-center rounded border border-line text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <ChevronRight className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium uppercase tracking-wider text-muted">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="py-1">
              {wd}
            </span>
          ))}
        </div>

        <div className="grid flex-1 auto-rows-fr grid-cols-7 gap-0.5">
          {calendarCells.map((cell, index) => {
            if (!cell) return <span key={`empty-${index}`} />;
            const isPast = cell.ymd < defaultDate;
            const isSelected = cell.ymd === date;
            const isToday = cell.ymd === defaultDate;

            return (
              <button
                key={cell.ymd}
                type="button"
                disabled={isPast}
                onClick={() => {
                  setDate(cell.ymd);
                  setMessage(null);
                }}
                aria-pressed={isSelected}
                aria-label={formatDate(cell.ymd)}
                className={
                  isSelected
                    ? "relative grid min-h-8 place-items-center rounded-md bg-accent text-xs font-semibold tabular-nums text-accent-contrast"
                    : isPast
                      ? "grid min-h-8 cursor-not-allowed place-items-center rounded-md text-xs tabular-nums text-muted/35"
                      : "relative grid min-h-8 place-items-center rounded-md text-xs font-medium tabular-nums text-foreground transition-colors hover:bg-surface-raised"
                }
              >
                {cell.day}
                {isToday && !isSelected ? (
                  <span className="absolute bottom-1 size-1 rounded-full bg-accent" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-foreground-secondary">
            Horarios · <span className="text-foreground">{formatDate(date)}</span>
          </p>
          <span className="text-[11px] text-muted">
            {loading ? (
              <span className="inline-flex items-center gap-1">
                <Loader2 className="size-3 animate-spin" aria-hidden />
                Cargando...
              </span>
            ) : (
              `${slots.length} disponible${slots.length === 1 ? "" : "s"}`
            )}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded-md bg-surface-raised"
              />
            ))}
          </div>
        ) : loadError ? (
          <p className="rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
            {loadError}
          </p>
        ) : slots.length === 0 ? (
          <p className="rounded-md border border-dashed border-line bg-surface-sunken/40 px-3 py-5 text-center text-xs text-muted">
            No quedan turnos libres para ese día. Probá otra fecha en el calendario.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {slots.map((slot) => {
              const active = selected?.start === slot.start;
              return (
                <button
                  key={slot.start}
                  type="button"
                  onClick={() => {
                    setSelected(active ? null : slot);
                    setMessage(null);
                  }}
                  aria-pressed={active}
                  className={
                    active
                      ? "flex flex-col items-start rounded-md border border-accent bg-accent-soft px-2.5 py-2 text-left"
                      : "flex flex-col items-start rounded-md border border-line bg-surface-sunken/60 px-2.5 py-2 text-left transition-colors hover:border-line-strong hover:bg-surface-raised"
                  }
                >
                  <span className="text-xs font-semibold tabular-nums text-foreground">
                    {formatTime(slot.start)}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted">
                    {formatARS(slot.price)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {message ? (
          <p
            role="status"
            className={
              message.tone === "ok"
                ? "rounded-md bg-success-soft px-3 py-2 text-xs text-success"
                : "rounded-md bg-danger-soft px-3 py-2 text-xs text-danger"
            }
          >
            {message.text}
          </p>
        ) : null}

        {isAuthed && teams.length === 0 ? (
          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <Users className="size-3.5" aria-hidden />
            ¿Tenés equipo?{" "}
            <Link href="/equipos" className="font-medium text-accent hover:underline">
              Creá uno
            </Link>{" "}
            para reservar a nombre del equipo.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col rounded-md border border-line bg-surface-sunken/50 p-3.5">
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div className="space-y-3">
            <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Resumen
            </p>
            <p className="mt-1 text-xs font-semibold text-foreground">{venueName}</p>
            <p className="text-[11px] text-muted">
              {courtName} · {formatDate(date)}
            </p>
          </div>

          <div className="rounded border border-line bg-surface px-3 py-2">
            {selected ? (
              <>
                <p className="text-base font-semibold tracking-tight tabular-nums text-foreground">
                  {formatTime(selected.start)}–{formatTime(selected.end)}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-muted">
                  <CalendarClock className="size-3" aria-hidden />
                  {duration} minutos
                </p>
              </>
            ) : (
              <p className="text-xs text-muted">
                Elegí un horario disponible para continuar.
              </p>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Total</span>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {selected ? formatARS(selected.price) : "—"}
              </span>
            </div>
            {mpConnected &&
            selected &&
            selected.price > 0 &&
            !splitWithRival &&
            depositPercent < 100 ? (
              <>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted">Seña online ({depositPercent}%)</span>
                  <span className="font-semibold tabular-nums text-accent">
                    {formatARS(
                      Math.round(((selected.price * depositPercent) / 100) * 100) /
                        100,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted">Saldo en cancha</span>
                  <span className="tabular-nums text-foreground-secondary">
                    {formatARS(
                      selected.price -
                        Math.round(((selected.price * depositPercent) / 100) * 100) /
                          100,
                    )}
                  </span>
                </div>
              </>
            ) : null}
          </div>
          </div>

          {selected ? (
            isAuthed ? (
              <>
                {teams.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    <Label htmlFor={`team-${courtId}`}>Equipo</Label>
                    <Select
                      id={`team-${courtId}`}
                      value={teamId}
                      className="h-8 text-xs"
                      onChange={(event) => {
                        const next = event.target.value;
                        setTeamId(next);
                        if (!next) setSplitWithRival(false);
                      }}
                    >
                      <option value="">Reserva personal</option>
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}

                {teamId && mpConnected && selected.price > 0 ? (
                  <label className="flex cursor-pointer items-start gap-2 rounded border border-line bg-surface px-2.5 py-2 text-[11px]">
                    <input
                      type="checkbox"
                      checked={splitWithRival}
                      onChange={(event) => setSplitWithRival(event.target.checked)}
                      className="mt-0.5 accent-[var(--color-accent)]"
                    />
                    <span>
                      <strong className="font-semibold text-foreground">
                        Dividir pago 50/50 con rival
                      </strong>
                      <span className="mt-0.5 block text-muted">
                        Cada equipo paga{" "}
                        {formatARS(Math.round((selected.price / 2) * 100) / 100)}.
                      </span>
                    </span>
                  </label>
                ) : null}

                <div className="flex flex-col gap-1">
                  <Label htmlFor={`notes-${courtId}`}>Nota (opcional)</Label>
                  <Input
                    id={`notes-${courtId}`}
                    value={notes}
                    maxLength={200}
                    className="h-8 text-xs"
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ej: necesitamos pecheras"
                  />
                </div>

                <Button
                  type="button"
                  size="md"
                  className="w-full"
                  onClick={handleReserve}
                  disabled={pending}
                >
                  {pending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Check className="size-3.5" aria-hidden />
                  )}
                  {pending
                    ? mpConnected && selected.price > 0
                      ? "Abriendo Mercado Pago..."
                      : "Reservando..."
                    : mpConnected && selected.price > 0
                      ? splitWithRival
                        ? `Pagar 50% (${formatARS(Math.round((selected.price / 2) * 100) / 100)})`
                        : depositPercent < 100
                          ? `Pagar seña (${formatARS(Math.round(((selected.price * depositPercent) / 100) * 100) / 100)})`
                          : "Pagar y reservar"
                      : "Confirmar reserva"}
                </Button>
                {mpConnected && selected.price > 0 ? (
                  <p className="text-center text-[11px] text-muted">
                    {splitWithRival
                      ? "Publica el partido y confirma cuando otro equipo pague su 50%."
                      : depositPercent < 100
                        ? "Pagás la seña online y el resto en el complejo."
                        : "Pagás con Mercado Pago directo al complejo."}
                  </p>
                ) : null}
              </>
            ) : (
              <Link
                href={`/login?next=/canchas/${venueSlug}`}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast"
              >
                <Lock className="size-3.5" aria-hidden />
                Entrá para reservar
              </Link>
            )
          ) : (
            <Button type="button" size="md" className="w-full" disabled>
              Elegí un horario
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
