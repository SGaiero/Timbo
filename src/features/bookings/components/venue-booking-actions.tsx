"use client";

import { Banknote, Ban, Check, Loader2, Repeat, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatARS } from "@/core/utils/format";
import type { Database } from "@/types/database.types";
import {
  cancelBooking,
  cancelBookingSeriesFuture,
  confirmBooking,
  markBookingVenuePaid,
  setBookingOutcome,
} from "@/features/bookings/actions";

type BookingStatus = Database["public"]["Enums"]["booking_status"];
type Action =
  | "confirm"
  | "cancel"
  | "completed"
  | "no_show"
  | "venue_paid"
  | "cancel_series";

export function VenueBookingActions({
  bookingId,
  status,
  started,
  seriesId = null,
  canMarkVenuePaid = false,
  remainingBalance = 0,
}: {
  bookingId: string;
  status: BookingStatus;
  started: boolean;
  seriesId?: string | null;
  canMarkVenuePaid?: boolean;
  remainingBalance?: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState("");

  async function run(kind: Action) {
    if (kind === "cancel" && !window.confirm("¿Cancelar esta reserva?")) return;
    if (
      kind === "cancel_series" &&
      !window.confirm("¿Dar de baja todos los turnos futuros de este turno fijo?")
    ) {
      return;
    }
    if (kind === "no_show" && !window.confirm("¿Marcar que el equipo no se presentó?")) {
      return;
    }

    setPending(kind);
    setError("");

    const result =
      kind === "confirm"
        ? await confirmBooking(bookingId)
        : kind === "cancel"
          ? await cancelBooking(bookingId)
          : kind === "venue_paid"
            ? await markBookingVenuePaid(bookingId)
            : kind === "cancel_series" && seriesId
              ? await cancelBookingSeriesFuture(seriesId)
              : await setBookingOutcome(
                  bookingId,
                  kind as "completed" | "no_show",
                );

    setPending(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {canMarkVenuePaid && remainingBalance > 0 ? (
          <button
            type="button"
            onClick={() => run("venue_paid")}
            disabled={pending !== null}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-success transition-colors hover:bg-success-soft disabled:opacity-50"
          >
            {pending === "venue_paid" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Banknote className="size-3.5" aria-hidden />
            )}
            Cobrado en cancha ({formatARS(remainingBalance)})
          </button>
        ) : null}

        {status === "pending" ? (
          <button
            type="button"
            onClick={() => run("confirm")}
            disabled={pending !== null}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast disabled:opacity-50"
          >
            {pending === "confirm" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Check className="size-3.5" aria-hidden />
            )}
            Confirmar
          </button>
        ) : null}

        {status === "confirmed" && started ? (
          <>
            <button
              type="button"
              onClick={() => run("completed")}
              disabled={pending !== null}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-success transition-colors hover:bg-success-soft disabled:opacity-50"
            >
              {pending === "completed" ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Check className="size-3.5" aria-hidden />
              )}
              Jugada
            </button>
            <button
              type="button"
              onClick={() => run("no_show")}
              disabled={pending !== null}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
            >
              {pending === "no_show" ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Ban className="size-3.5" aria-hidden />
              )}
              No vino
            </button>
          </>
        ) : null}

        {status === "pending" || (status === "confirmed" && !started) ? (
          <button
            type="button"
            onClick={() => run("cancel")}
            disabled={pending !== null}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
          >
            {pending === "cancel" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <X className="size-3.5" aria-hidden />
            )}
            Cancelar
          </button>
        ) : null}

        {seriesId && !started && (status === "pending" || status === "confirmed") ? (
          <button
            type="button"
            onClick={() => run("cancel_series")}
            disabled={pending !== null}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
          >
            {pending === "cancel_series" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Repeat className="size-3.5" aria-hidden />
            )}
            Baja serie
          </button>
        ) : null}
      </div>
      {error ? <p className="max-w-56 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}
