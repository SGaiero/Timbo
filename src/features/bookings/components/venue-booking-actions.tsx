"use client";

import { Ban, Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Database } from "@/types/database.types";
import {
  cancelBooking,
  confirmBooking,
  setBookingOutcome,
} from "@/features/bookings/actions";

type BookingStatus = Database["public"]["Enums"]["booking_status"];
type Action = "confirm" | "cancel" | "completed" | "no_show";

export function VenueBookingActions({
  bookingId,
  status,
  started,
}: {
  bookingId: string;
  status: BookingStatus;
  started: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState("");

  async function run(kind: Action) {
    if (kind === "cancel" && !window.confirm("¿Cancelar esta reserva?")) return;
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
          : await setBookingOutcome(bookingId, kind);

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
      </div>
      {error ? <p className="max-w-56 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}
