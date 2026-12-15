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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-foreground">Comisión</p>
        {isSuspended ? (
          <p className="text-xs text-danger">Complejo suspendido</p>
        ) : null}
      </div>
      <span className="text-xs font-medium tabular-nums text-muted">
        {commissionPercent}% por cobro online
      </span>
    </div>
  );
}
