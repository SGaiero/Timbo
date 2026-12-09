"use client";

import { Loader2, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Result } from "@/core/result/result";
import {
  deleteAvailability,
  deleteRate,
  toggleCourtActive,
} from "@/features/venues/actions";

function useAdminAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<Result<null>>) {
    setPending(true);
    setError("");
    const result = await action();
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return { pending, error, run };
}

export function ToggleCourtButton({
  courtId,
  active,
}: {
  courtId: string;
  active: boolean;
}) {
  const { pending, error, run } = useAdminAction();

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => toggleCourtActive(courtId))}
        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-2.5 text-xs font-semibold transition-colors hover:bg-surface-raised disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3 animate-spin" aria-hidden />
        ) : (
          <Power className="size-3" aria-hidden />
        )}
        {active ? "Desactivar" : "Activar"}
      </button>
      {error ? <p className="max-w-48 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}

export function DeleteRateButton({ rateId }: { rateId: string }) {
  const { pending, error, run } = useAdminAction();

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <button
        type="button"
        disabled={pending}
        aria-label="Eliminar tarifa"
        onClick={() => {
          if (!window.confirm("¿Eliminar esta tarifa?")) return;
          run(() => deleteRate(rateId));
        }}
        className="text-xs font-medium text-danger hover:underline disabled:opacity-50"
      >
        {pending ? "Eliminando..." : "Eliminar"}
      </button>
      {error ? <span className="text-[11px] text-danger">{error}</span> : null}
    </span>
  );
}

export function DeleteAvailabilityButton({
  availabilityId,
}: {
  availabilityId: string;
}) {
  const { pending, error, run } = useAdminAction();

  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <button
        type="button"
        disabled={pending}
        aria-label="Eliminar franja"
        onClick={() => {
          if (!window.confirm("¿Eliminar esta franja horaria?")) return;
          run(() => deleteAvailability(availabilityId));
        }}
        className="text-xs font-medium text-danger hover:underline disabled:opacity-50"
      >
        {pending ? "Eliminando..." : "Eliminar"}
      </button>
      {error ? <span className="text-[11px] text-danger">{error}</span> : null}
    </span>
  );
}
