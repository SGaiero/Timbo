"use client";

import { Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { respondChallengeInvitation } from "@/features/matchmaking/actions";

export function RespondChallengeInvitationButtons({
  invitationId,
}: {
  invitationId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"accept" | "decline" | null>(null);
  const [feedback, setFeedback] = useState<{
    status: "idle" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });

  async function respond(accept: boolean) {
    setPending(accept ? "accept" : "decline");
    setFeedback({ status: "idle", message: "" });
    try {
      const result = await respondChallengeInvitation(invitationId, accept);
      if (result.status === "error") {
        setFeedback({ status: "error", message: result.message });
        return;
      }
      setFeedback({ status: "success", message: result.message });
      router.refresh();
    } catch {
      setFeedback({
        status: "error",
        message: "No pudimos responder la invitación.",
      });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => respond(false)}
          disabled={pending !== null}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
        >
          {pending === "decline" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <X className="size-3.5" aria-hidden />
          )}
          Rechazar
        </button>
        <button
          type="button"
          onClick={() => respond(true)}
          disabled={pending !== null}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          {pending === "accept" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Check className="size-3.5" aria-hidden />
          )}
          Aceptar
        </button>
      </div>
      <FormAlert
        status={feedback.status}
        message={feedback.message}
        className="text-right"
      />
    </div>
  );
}
