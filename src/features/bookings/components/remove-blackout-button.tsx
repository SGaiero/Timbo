"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteBlackout } from "@/features/venues/actions";

export function RemoveBlackoutButton({ blackoutId }: { blackoutId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (!window.confirm("¿Liberar este horario bloqueado?")) return;
    setPending(true);
    setError("");
    const result = await deleteBlackout(blackoutId);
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
        onClick={run}
        disabled={pending}
        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-2.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3 animate-spin" aria-hidden />
        ) : (
          <X className="size-3" aria-hidden />
        )}
        Liberar
      </button>
      {error ? <p className="max-w-48 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}
