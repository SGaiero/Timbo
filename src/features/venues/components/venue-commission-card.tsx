"use client";

import { Eye, EyeOff, Percent } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { toggleVenuePublish } from "@/features/venues/actions";
import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueCommissionCard({
  venue,
  commissionPercent,
}: {
  venue: VenueDetail;
  commissionPercent: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const isPublished = venue.status === "active";
  const isSuspended = venue.status === "suspended";

  function handleToggle() {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await toggleVenuePublish(venue.id, !isPublished);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: isPublished
          ? "Complejo pausado. Ya no aparece en la búsqueda."
          : "Complejo publicado y visible para reservas.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-line bg-surface-sunken/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Percent className="size-4 text-accent" aria-hidden />
            <h3 className="text-sm font-semibold">
              Sin abono mensual · {commissionPercent}% por reserva online
            </h3>
          </div>
          <p className="text-xs text-muted">
            Publicar tu complejo en Timbo es gratis. Solo se descuenta automáticamente una comisión del{" "}
            <strong className="font-semibold text-foreground">{commissionPercent}%</strong>{" "}
            sobre cada reserva que se paga online por Mercado Pago (sin recargos para el jugador).
          </p>
        </div>

        <Badge tone={isPublished ? "success" : "neutral"}>
          {isPublished ? "Publicado" : isSuspended ? "Suspendido" : "En borrador"}
        </Badge>
      </div>

      {!isSuspended ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-xs text-muted">
            {isPublished
              ? "Tu complejo aparece en el buscador de canchas."
              : "Cuando tengas tus canchas y horarios cargados, publicalo gratis."}
          </p>
          <Button
            type="button"
            size="sm"
            variant={isPublished ? "secondary" : "primary"}
            disabled={isPending}
            onClick={handleToggle}
          >
            {isPublished ? (
              <EyeOff className="size-3.5" aria-hidden />
            ) : (
              <Eye className="size-3.5" aria-hidden />
            )}
            {isPending
              ? "Guardando..."
              : isPublished
                ? "Pausar publicación"
                : "Publicar complejo gratis"}
          </Button>
        </div>
      ) : (
        <p className="rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger">
          Este complejo está suspendido por administración. Contactá a soporte para reactivarlo.
        </p>
      )}

      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
