export const ARGENTINA_TZ = "America/Argentina/Buenos_Aires";

/**
 * Un input `datetime-local` no trae zona. Timbo opera en Argentina (sin DST),
 * así que interpretamos ese valor como hora argentina antes de convertirlo a
 * timestamptz (UTC) para Postgres.
 */
export function argentinaLocalToIso(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return null;
  const [, y, m, d, h, min, s = "00"] = match;
  const iso = `${y}-${m}-${d}T${h}:${min}:${s}-03:00`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Fecha de hoy (YYYY-MM-DD) en horario argentino, sin importar el server. */
export function todayInArgentina(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ARGENTINA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Convierte un ISO/UTC al valor que espera un input datetime-local argentino. */
export function isoToArgentinaInput(value: string | Date): string {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ARGENTINA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export const WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

export const WEEKDAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;

export function weekdayLabel(weekday: number | null): string {
  if (weekday === null) return "Todos los días";
  return WEEKDAYS[weekday] ?? "—";
}
