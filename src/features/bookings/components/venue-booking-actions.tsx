"use client";

import { Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Database } from "@/types/database.types";
import { cancelBooking, confirmBooking } from "@/features/bookings/actions";

type BookingStatus = Database["public"]["Enums"]["booking_status"];

export function VenueBookingActions({
  bookingId,
  status,
}: {
  bookingId: string;
  status: BookingStatus;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"confirm" | "cancel" | null>(null);
  const [error, setError] = useState("");

  async function run(kind: "confirm" | "cancel") {
    if (kind === "cancel" && !window.confirm("¿Cancelar esta reserva?")) return;
    setPending(kind);
    setError("");
    const result =
      kind === "confirm" ? await confirmBooking(bookingId) : await cancelBooking(bookingId);
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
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
        {status === "pending" || status === "confirmed" ? (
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
