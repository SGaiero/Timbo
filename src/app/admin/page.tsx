import { Building2, CreditCard, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile } from "@/core/auth/session";
import { formatARS, formatDate } from "@/core/utils/format";
import { getMercadoPagoConfig } from "@/features/billing/mercadopago";
import { AdminVenueControls } from "@/features/venues/components/admin-venue-controls";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administración · Timbo" };

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) {
    redirect("/inicio");
  }

  const hasServiceKey = Boolean(getServiceRoleKey());
  const db = hasServiceKey ? createAdminClient() : await createClient();
  const { priceArs } = getMercadoPagoConfig();

  const [venuesRes, paymentsRes, courtsRes] = await Promise.all([
    db
      .from("venues")
      .select(
        "id,name,slug,address,phone,status,active_until,created_at,cities(name)",
      )
      .order("created_at", { ascending: false }),
    db
      .from("venue_payments")
      .select("id,venue_id,provider,amount,days_granted,created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    db.from("courts").select("id,venue_id").eq("is_active", true),
  ]);

  const venues = venuesRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const courts = courtsRes.data ?? [];

  const courtsByVenue = new Map<string, number>();
  for (const court of courts) {
    courtsByVenue.set(court.venue_id, (courtsByVenue.get(court.venue_id) ?? 0) + 1);
  }

  const lastPaymentByVenue = new Map<
    string,
    { amount: number; provider: string; createdAt: string }
  >();
  for (const payment of payments) {
    if (!lastPaymentByVenue.has(payment.venue_id)) {
      lastPaymentByVenue.set(payment.venue_id, {
        amount: payment.amount,
        provider: payment.provider,
        createdAt: payment.created_at,
      });
    }
  }

  const now = Date.now();
  const activeCount = venues.filter((v) => v.status === "active").length;
  const suspendedCount = venues.filter((v) => v.status === "suspended").length;
  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount ?? 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Complejos y abonos" />

      {!hasServiceKey ? (
        <FormAlert
          status="error"
          message="Falta SUPABASE_SERVICE_ROLE_KEY en el servidor: solo ves los complejos publicados o propios."
        />
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Complejos totales"
          value={venues.length}
          icon={Building2}
        />
        <AdminStat
          label="Publicados"
          value={activeCount}
          icon={ShieldCheck}
        />
        <AdminStat
          label="Suspendidos"
          value={suspendedCount}
          icon={ShieldAlert}
        />
        <AdminStat
          label="Cobrado (últ. 50)"
          value={formatARS(totalRevenue)}
          icon={CreditCard}
        />
      </section>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {venues.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No hay complejos registrados todavía.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {venues.map((venue) => {
              const activeUntilMs = venue.active_until
                ? new Date(venue.active_until).getTime()
                : 0;
              const isSubValid = activeUntilMs > now;
              const cityName =
                venue.cities && !Array.isArray(venue.cities)
                  ? venue.cities.name
                  : null;
              const courtCount = courtsByVenue.get(venue.id) ?? 0;
              const lastPayment = lastPaymentByVenue.get(venue.id);

              return (
                <div
                  key={venue.id}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-surface-raised/30 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {venue.name}
                      </span>
                      <VenueStatusBadge status={venue.status} />
                      <span className="text-xs text-muted">
                        {courtCount} cancha{courtCount === 1 ? "" : "s"}
                      </span>
                    </div>

                    <p className="text-xs text-muted">
                      {venue.address}
                      {cityName ? ` · ${cityName}` : ""}
                      {venue.phone ? ` · ${venue.phone}` : ""}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-secondary">
                      <span>
                        Abono:{" "}
                        <strong
                          className={isSubValid ? "text-accent" : "text-warning"}
                        >
                          {venue.active_until
                            ? isSubValid
                              ? `Vigente hasta ${formatDate(venue.active_until)}`
                              : `Vencido (${formatDate(venue.active_until)})`
                            : "Sin abono"}
                        </strong>
                      </span>
                      {lastPayment ? (
                        <span className="text-muted">
                          Último:{" "}
                          <strong className="text-foreground-secondary">
                            {lastPayment.amount > 0
                              ? formatARS(lastPayment.amount)
                              : "Bonificado"}
                          </strong>{" "}
                          ({lastPayment.provider === "mercadopago" ? "MP" : "Manual"} ·{" "}
                          {formatDate(lastPayment.createdAt)})
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <AdminVenueControls
                      venueId={venue.id}
                      status={venue.status}
                      defaultAmount={priceArs}
                      hasManualPayment={payments.some(
                        (p) => p.venue_id === venue.id && p.provider === "manual",
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AdminStat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof Building2;
}) {
  return (
    <Card className="p-4">
      <CardContent className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {label}
          </span>
          <Icon className="size-4 text-accent" aria-hidden />
        </div>
        <p className="font-display text-2xl font-bold tracking-tight tabular-nums">
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
