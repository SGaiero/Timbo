"use client";

import { Check, Loader2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  adminApproveVenueRequest,
  adminRejectVenueRequest,
} from "@/features/venues/actions";

export function AdminVenueRequestControls({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition();
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  function handleApprove() {
    setAction("approve");
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const res = await adminApproveVenueRequest(userId);
      if (!res.ok) {
        setFeedback({ status: "error", message: res.error });
        setAction(null);
        return;
      }
      setFeedback({ status: "success", message: "Solicitud aprobada." });
    });
  }

  function handleReject() {
    setAction("reject");
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const res = await adminRejectVenueRequest(userId);
      if (!res.ok) {
        setFeedback({ status: "error", message: res.error });
        setAction(null);
        return;
      }
      setFeedback({ status: "success", message: "Solicitud rechazada." });
    });
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={handleApprove}
        >
          {isPending && action === "approve" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Check className="size-3.5" aria-hidden />
          )}
          Aprobar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={isPending}
          onClick={handleReject}
        >
          {isPending && action === "reject" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <X className="size-3.5" aria-hidden />
          )}
          Rechazar
        </Button>
      </div>
      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
