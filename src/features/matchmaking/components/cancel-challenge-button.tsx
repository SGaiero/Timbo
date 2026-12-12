"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelChallenge } from "@/features/matchmaking/actions";

export function CancelChallengeButton({ challengeId }: { challengeId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel() {
    if (!window.confirm("¿Cancelar el partido? Las postulaciones quedan sin efecto.")) {
      return;
    }
    setPending(true);
    setError("");
    const result = await cancelChallenge(challengeId);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleCancel}
        disabled={pending}
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <X className="size-4" aria-hidden />
        )}
        {pending ? "Cancelando..." : "Cancelar partido"}
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
