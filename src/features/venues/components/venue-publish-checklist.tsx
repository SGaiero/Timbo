"use client";

import { CheckCircle2, Circle, Eye } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { cn } from "@/core/utils/cn";
import { toggleVenuePublish } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenuePublishChecklist({ venue }: { venue: VenueDetail }) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const activeCourts = venue.courts.filter((c) => c.isActive);
  const courtsReady =
    activeCourts.length > 0 &&
    activeCourts.every(
      (c) => c.rates.length > 0 && c.availability.length > 0,
    );
  const hasSubscription = Boolean(
    venue.activeUntil && new Date(venue.activeUntil).getTime() > Date.now(),
  );
  const isPublished = venue.status === "active";
  const canPublish = courtsReady && hasSubscription && !isPublished;

  if (isPublished && hasSubscription) return null;

  function handlePublish() {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await toggleVenuePublish(venue.id, true);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: "Complejo publicado.",
      });
    });
  }

  return (
    <div className="space-y-2 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="font-semibold text-foreground">{venue.name}:</span>

          <StepLink
            done={courtsReady}
            label="1. Canchas y horarios"
            href="/panel/canchas"
          />
          <StepLink
            done={hasSubscription}
            label="2. Abono activo"
            href="/panel/abono"
          />
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium",
              isPublished ? "text-accent" : "text-muted",
            )}
          >
            {isPublished ? (
              <CheckCircle2 className="size-3.5 text-accent" aria-hidden />
            ) : (
              <Circle className="size-3.5" aria-hidden />
            )}
            3. Publicado
          </span>
        </div>

        {!isPublished ? (
          <Button
            type="button"
            size="sm"
            disabled={!canPublish || isPending}
            onClick={handlePublish}
          >
            <Eye className="size-3.5" aria-hidden />
            {isPending ? "Publicando..." : "Publicar"}
          </Button>
        ) : null}
      </div>

      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}

function StepLink({
  done,
  label,
  href,
}: {
  done: boolean;
  label: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline",
        done ? "text-accent" : "text-foreground-secondary",
      )}
    >
      {done ? (
        <CheckCircle2 className="size-3.5 shrink-0 text-accent" aria-hidden />
      ) : (
        <Circle className="size-3.5 shrink-0 text-muted" aria-hidden />
      )}
      {label}
    </Link>
  );
}
