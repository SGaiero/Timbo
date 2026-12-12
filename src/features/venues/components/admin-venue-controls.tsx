"use client";

import { CalendarPlus, CheckCircle2, PauseCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { adminGrantVenueDays, adminSetVenueStatus } from "@/features/venues/actions";

export function AdminVenueControls({
  venueId,
  status,
  defaultAmount,
}: {
  venueId: string;
  status: "draft" | "active" | "suspended";
  defaultAmount: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  function handleGrant(days: number, amount?: number) {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await adminGrantVenueDays(venueId, days, amount);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: `Se sumaron ${days} días al abono.`,
      });
    });
  }

  function handleStatus(nextStatus: "draft" | "active" | "suspended") {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await adminSetVenueStatus(venueId, nextStatus);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: "Estado actualizado.",
      });
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={() => handleGrant(30, defaultAmount)}
        >
          <CalendarPlus className="size-3.5" aria-hidden />
          +30 días (pago)
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={isPending}
          onClick={() => handleGrant(7, 0)}
        >
          +7 días prueba
        </Button>

        {status !== "active" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isPending}
            onClick={() => handleStatus("active")}
          >
            <CheckCircle2 className="size-3.5" aria-hidden />
            Activar
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isPending}
            onClick={() => handleStatus("suspended")}
          >
            <PauseCircle className="size-3.5" aria-hidden />
            Suspender
          </Button>
        )}
      </div>
      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
