"use client";

import { Check, Loader2, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { removeFriend, respondFriendRequest } from "@/features/friends/actions";

export function RespondFriendRequestButtons({
  friendshipId,
  compact = false,
}: {
  friendshipId: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState("");

  async function handleRespond(accept: boolean) {
    setPending(accept ? "accept" : "decline");
    setError("");
    const res = await respondFriendRequest(friendshipId, accept);
    setPending(null);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleRespond(true)}
          disabled={pending !== null}
          className="inline-flex h-8 items-center gap-1 rounded-sm bg-accent px-2.5 text-xs font-semibold text-accent-contrast disabled:opacity-50"
        >
          {pending === "accept" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Check className="size-3.5" aria-hidden />
          )}
          Aceptar
        </button>
        <button
          type="button"
          onClick={() => handleRespond(false)}
          disabled={pending !== null}
          className="inline-flex h-8 items-center gap-1 rounded-sm border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
        >
          {pending === "decline" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <X className="size-3.5" aria-hidden />
          )}
          {compact ? "" : "Rechazar"}
        </button>
      </div>
      {error ? <p className="text-[11px] text-danger">{error}</p> : null}
    </div>
  );
}

export function RemoveFriendButton({
  friendshipId,
  label = "Eliminar",
}: {
  friendshipId: string;
  label?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleRemove() {
    setPending(true);
    const res = await removeFriend(friendshipId);
    setPending(false);
    if (res.ok) router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleRemove}
      disabled={pending}
      className="inline-flex h-7 items-center gap-1 rounded-sm border border-line px-2 text-xs font-medium text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger disabled:opacity-50"
    >
      {pending ? (
        <Loader2 className="size-3 animate-spin" aria-hidden />
      ) : (
        <Trash2 className="size-3" aria-hidden />
      )}
      {label}
    </button>
  );
}
