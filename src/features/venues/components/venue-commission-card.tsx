import type { VenueDetail } from "@/features/venues/data/queries";

export function VenueCommissionCard({
  venue,
  commissionPercent,
}: {
  venue: VenueDetail;
  commissionPercent: number;
}) {
  const isSuspended = venue.status === "suspended";

  return (
    <section className="grid gap-5 md:grid-cols-[240px_1fr] md:gap-12">
      <div className="space-y-1">
        <h3 className="font-display text-sm font-semibold tracking-tight text-foreground">
          Comisión
        </h3>
        <p className="text-[11px] leading-relaxed text-muted">
          Sin abono mensual. Solo se descuenta en pagos online.
        </p>
      </div>

      <div className="max-w-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-3">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">
              {commissionPercent}% por reserva online
            </p>
            <p className="text-[11px] text-muted">
              {isSuspended
                ? "Complejo suspendido por administración."
                : "Sin costo fijo ni recargos para el jugador."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
