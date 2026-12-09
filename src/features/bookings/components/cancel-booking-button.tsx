"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelBooking } from "@/features/bookings/actions";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel() {
    if (!window.confirm("¿Cancelar esta reserva? El turno se libera para otros.")) {
      return;
    }
    setPending(true);
    setError("");
    const result = await cancelBooking(bookingId);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleCancel}
        disabled={pending}
        className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <X className="size-3.5" aria-hidden />
        )}
        {pending ? "Cancelando..." : "Cancelar"}
      </button>
      {error ? <p className="max-w-48 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}
