"use client";

import { Loader2, Link2Off } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { revokeInvite } from "@/features/teams/actions";

export function RevokeInviteButton({
  inviteId,
  teamId,
}: {
  inviteId: string;
  teamId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleRevoke() {
    if (!window.confirm("¿Revocar este link? Quien ya lo tenga abierto no podrá usarlo.")) {
      return;
    }
    setPending(true);
    setError("");
    const result = await revokeInvite(inviteId, teamId);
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
        onClick={handleRevoke}
        disabled={pending}
        className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-2.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Link2Off className="size-3.5" aria-hidden />
        )}
        {pending ? "Revocando..." : "Revocar"}
      </button>
      {error ? <p className="max-w-48 text-right text-xs text-danger">{error}</p> : null}
    </div>
  );
}
