"use client";

import { CalendarPlus, Check, Loader2, Repeat } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatARS, formatTime } from "@/core/utils/format";
import {
  createManualBooking,
  createRecurringManualBookings,
  fetchAvailableSlots,
  type Slot,
} from "@/features/bookings/actions";

type CourtOption = {
  id: string;
  name: string;
  format: string;
};

export function ManualBookingForm({
  courts,
  defaultDate,
  minDate,
}: {
  courts: CourtOption[];
  defaultDate: string;
  minDate: string;
}) {
  const router = useRouter();
  const [courtId, setCourtId] = useState(courts[0]?.id ?? "");
  const [date, setDate] = useState(defaultDate < minDate ? minDate : defaultDate);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<Slot | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [weeks, setWeeks] = useState("4");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setDate(defaultDate < minDate ? minDate : defaultDate);
  }, [defaultDate, minDate]);

  useEffect(() => {
    if (!courtId) return;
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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !courtId) return;

    setPending(true);
    setMessage(null);

    if (isRecurring) {
      const result = await createRecurringManualBookings({
        courtId,
        startsAt: selected.start,
        endsAt: selected.end,
        customerName,
        ...(customerPhone.trim() ? { customerPhone: customerPhone.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        weeks: Number(weeks) || 4,
      });

      setPending(false);

      if (!result.ok) {
        setMessage({ tone: "error", text: result.error });
        return;
      }

      setSlots((current) =>
        current.filter(
          (slot) => slot.start !== selected.start || slot.end !== selected.end,
        ),
      );
      setSelected(null);
      setCustomerName("");
      setCustomerPhone("");
      setNotes("");
      setIsRecurring(false);

      const skippedMsg =
        result.data.skippedDates.length > 0
          ? ` (se omitieron ${result.data.skippedDates.length} fechas ocupadas)`
          : "";
      setMessage({
        tone: "ok",
        text: `Turno fijo creado: ${result.data.createdCount} semanas confirmadas${skippedMsg}.`,
      });
      router.refresh();
      return;
    }

    const result = await createManualBooking({
      courtId,
      startsAt: selected.start,
      endsAt: selected.end,
      customerName,
      ...(customerPhone.trim() ? { customerPhone: customerPhone.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });

    setPending(false);

    if (!result.ok) {
      setMessage({ tone: "error", text: result.error });
      return;
    }

    setSlots((current) =>
      current.filter(
        (slot) => slot.start !== selected.start || slot.end !== selected.end,
      ),
    );
    setSelected(null);
    setCustomerName("");
    setCustomerPhone("");
    setNotes("");
    setMessage({
      tone: "ok",
      text: "Reserva manual cargada y confirmada en la agenda.",
    });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-court">Cancha</Label>
          <Select
            id="manual-court"
            value={courtId}
            onChange={(event) => setCourtId(event.target.value)}
          >
            {courts.map((court) => (
              <option key={court.id} value={court.id}>
                {court.name} ({court.format.toUpperCase()})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-date">Fecha</Label>
          <Input
            id="manual-date"
            type="date"
            min={minDate}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label>Horario disponible</Label>
          <span className="text-xs text-muted">
            {loading
              ? "Cargando..."
              : `${slots.length} libre${slots.length === 1 ? "" : "s"}`}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-sm bg-surface-raised"
              />
            ))}
          </div>
        ) : loadError ? (
          <p className="rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger">
            {loadError}
          </p>
        ) : slots.length === 0 ? (
          <p className="rounded-sm bg-surface-sunken px-3 py-2.5 text-xs text-muted">
            No quedan turnos disponibles para esa cancha en esta fecha.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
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
                      ? "flex flex-col items-start rounded-sm border border-accent bg-accent-soft px-2.5 py-1.5 text-left"
                      : "flex flex-col items-start rounded-sm border border-line bg-surface-sunken px-2.5 py-1.5 text-left transition-colors hover:border-line-strong"
                  }
                >
                  <span className="text-sm font-semibold tabular-nums">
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
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-name">Cliente o equipo *</Label>
          <Input
            id="manual-name"
            required
            minLength={2}
            maxLength={80}
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            placeholder="Ej: Juan Pérez / Los Amigos"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-phone">WhatsApp / teléfono</Label>
          <Input
            id="manual-phone"
            type="tel"
            maxLength={30}
            value={customerPhone}
            onChange={(event) => setCustomerPhone(event.target.value)}
            placeholder="Ej: 11 5555-1234"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-notes">Nota (opcional)</Label>
          <Input
            id="manual-notes"
            maxLength={140}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Ej: seña en efectivo"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface-sunken/50 px-3 py-2.5">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
          <input
            type="checkbox"
            checked={isRecurring}
            onChange={(event) => setIsRecurring(event.target.checked)}
            className="size-4 accent-[var(--accent-primary)]"
          />
          <Repeat className="size-3.5 text-accent" aria-hidden />
          Repetir todas las semanas (Turno fijo)
        </label>

        {isRecurring ? (
          <div className="flex items-center gap-2">
            <Label htmlFor="manual-weeks" className="text-xs text-muted">
              Duración
            </Label>
            <Select
              id="manual-weeks"
              value={weeks}
              onChange={(event) => setWeeks(event.target.value)}
              className="h-8 w-32 text-xs"
            >
              <option value="4">4 semanas</option>
              <option value="8">8 semanas</option>
              <option value="12">12 semanas</option>
            </Select>
          </div>
        ) : null}
      </div>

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

      <div className="flex items-center justify-end gap-2">
        <Button
          type="submit"
          disabled={!selected || customerName.trim().length < 2 || pending}
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : selected ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <CalendarPlus className="size-4" aria-hidden />
          )}
          {pending
            ? "Cargando..."
            : selected
              ? isRecurring
                ? `Confirmar ${weeks} semanas (${formatTime(selected.start)})`
                : `Confirmar ${formatTime(selected.start)} (${formatARS(selected.price)})`
              : "Elegí un horario"}
        </Button>
      </div>
    </form>
  );
}
