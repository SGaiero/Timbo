"use client";

import { CalendarClock, Check, Loader2, Lock, Users } from "lucide-react";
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
  teams: TeamOption[];
  isAuthed: boolean;
  defaultDate: string;
};

export function AvailabilityPicker({
  courtId,
  courtName,
  venueName,
  venueSlug,
  mpConnected = false,
  teams,
  isAuthed,
  defaultDate,
}: Props) {
  const router = useRouter();
  const [date, setDate] = useState(defaultDate);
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
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-40 flex-1">
            <Label htmlFor={`fecha-${courtId}`}>Fecha</Label>
            <Input
              id={`fecha-${courtId}`}
              type="date"
              value={date}
              min={defaultDate}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1"
            />
          </div>
          <span className="grid h-11 place-items-center rounded-sm bg-surface-sunken px-3 text-xs text-muted">
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-label="Cargando horarios" />
            ) : (
              `${slots.length} turno${slots.length === 1 ? "" : "s"}`
            )}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-sm bg-surface-raised"
              />
            ))}
          </div>
        ) : loadError ? (
          <p className="rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">
            {loadError}
          </p>
        ) : slots.length === 0 ? (
          <p className="rounded-sm bg-surface-sunken px-3 py-3 text-sm text-muted">
            No quedan turnos libres para ese día. Probá con otra fecha.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                      ? "flex flex-col items-start rounded-sm border border-accent bg-accent-soft px-3 py-2 text-left"
                      : "flex flex-col items-start rounded-sm border border-line bg-surface-sunken px-3 py-2 text-left transition-colors hover:border-line-strong"
                  }
                >
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {formatTime(slot.start)}
                  </span>
                  <span className="text-xs tabular-nums text-muted">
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
                ? "rounded-sm bg-success-soft px-3 py-2 text-sm text-success"
                : "rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger"
            }
          >
            {message.text}
          </p>
        ) : null}

        {isAuthed && teams.length === 0 ? (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Users className="size-3.5" aria-hidden />
            ¿Tenés equipo?{" "}
            <Link href="/equipos" className="font-medium text-accent hover:underline">
              Creá uno
            </Link>{" "}
            para reservar a nombre del equipo.
          </p>
        ) : null}
      </div>

      <div className="lg:sticky lg:top-20">
        <div className="space-y-3 rounded-lg border border-line bg-surface p-4 shadow-card">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Tu reserva
            </p>
            <p className="mt-1 text-sm font-semibold">{venueName}</p>
            <p className="text-xs text-muted">
              {courtName} · {formatDate(date)}
            </p>
          </div>

          <div className="rounded-sm bg-surface-sunken px-3 py-2.5">
            {selected ? (
              <>
                <p className="text-xl font-bold tracking-tight tabular-nums">
                  {formatTime(selected.start)}–{formatTime(selected.end)}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <CalendarClock className="size-3.5" aria-hidden />
                  {duration} minutos
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                Elegí un horario disponible para continuar.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted">Total</span>
            <span className="text-lg font-bold tabular-nums">
              {selected ? formatARS(selected.price) : "—"}
            </span>
          </div>

          {selected ? (
            isAuthed ? (
              <>
                {teams.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`team-${courtId}`}>Equipo</Label>
                    <Select
                      id={`team-${courtId}`}
                      value={teamId}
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
                  <label className="flex cursor-pointer items-start gap-2 rounded-sm border border-line bg-surface-sunken px-3 py-2 text-xs">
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
                        No pagás ahora: cuando cierres el partido, cada equipo paga{" "}
                        {formatARS(Math.round((selected.price / 2) * 100) / 100)}.
                      </span>
                    </span>
                  </label>
                ) : null}

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`notes-${courtId}`}>Nota (opcional)</Label>
                  <Input
                    id={`notes-${courtId}`}
                    value={notes}
                    maxLength={200}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ej: necesitamos pecheras"
                  />
                </div>

                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  onClick={handleReserve}
                  disabled={pending}
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Check className="size-4" aria-hidden />
                  )}
                  {pending
                    ? mpConnected && selected.price > 0 && !splitWithRival
                      ? "Abriendo Mercado Pago..."
                      : "Reservando..."
                    : mpConnected && selected.price > 0
                      ? splitWithRival
                        ? "Apartar para partido 50/50"
                        : "Pagar y reservar"
                      : "Confirmar reserva"}
                </Button>
                {mpConnected && selected.price > 0 ? (
                  <p className="text-center text-[11px] text-muted">
                    {splitWithRival
                      ? "La reserva se confirma cuando ambos equipos paguen su mitad."
                      : "Pagás con Mercado Pago directo al complejo."}
                  </p>
                ) : null}
              </>
            ) : (
              <Link
                href={`/login?next=/canchas/${venueSlug}`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
              >
                <Lock className="size-4" aria-hidden />
                Entrá para reservar
              </Link>
            )
          ) : (
            <Button type="button" size="lg" className="w-full" disabled>
              Elegí un horario
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
