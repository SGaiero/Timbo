import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile } from "@/core/auth/session";
import { formatARS, formatDate } from "@/core/utils/format";
import { getMercadoPagoConfig } from "@/features/billing/mercadopago";
import { listCities } from "@/features/profile/data/queries";
import { AdminVenueControls } from "@/features/venues/components/admin-venue-controls";
import { AdminVenueRequestControls } from "@/features/venues/components/admin-venue-requests";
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

  const [venuesRes, paymentsRes, courtsRes, cities, usersRes] = await Promise.all([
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
    listCities(),
    hasServiceKey
      ? createAdminClient().auth.admin.listUsers({ perPage: 200 })
      : Promise.resolve({ data: { users: [] }, error: null }),
  ]);

  const venues = venuesRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const courts = courtsRes.data ?? [];
  const cityById = new Map(cities.map((c) => [c.id, c.label]));
  const pendingRequests = (usersRes.data?.users ?? []).filter(
    (u) => u.user_metadata?.venue_approval === "pending",
  );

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
    <div className="space-y-6">
      <PageHeader
        title="Complejos y solicitudes"
        description="Aprobá nuevas cuentas de complejos y administrá los publicados."
      />

      {!hasServiceKey ? (
        <FormAlert
          status="error"
          message="Falta SUPABASE_SERVICE_ROLE_KEY en el servidor: solo ves los complejos publicados o propios."
        />
      ) : null}

      <section className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-4 sm:divide-y-0">
        <AdminStat label="Solicitudes" value={pendingRequests.length} />
        <AdminStat label="Complejos" value={venues.length} />
        <AdminStat label="Publicados" value={activeCount} />
        <AdminStat label="Suspendidos" value={suspendedCount} />
      </section>

      {pendingRequests.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-warning/40 bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-warning-soft/50 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-warning">
              Solicitudes pendientes de aprobación ({pendingRequests.length})
            </span>
          </div>
          <ul className="divide-y divide-line">
            {pendingRequests.map((reqUser) => {
              const meta = reqUser.user_metadata ?? {};
              const reqVenue = meta.requested_venue as
                | {
                    name?: string;
                    address?: string;
                    cityId?: number;
                    phone?: string;
                  }
                | undefined;
              const cityLabel = reqVenue?.cityId
                ? cityById.get(reqVenue.cityId)
                : null;

              return (
                <li
                  key={reqUser.id}
                  className="flex flex-col gap-3 px-3.5 py-3 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-foreground">
                        {reqVenue?.name ?? "Complejo sin nombre"}
                      </span>
                      <Badge tone="warning">Pendiente</Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {reqVenue?.address ?? "Sin dirección"}
                      {cityLabel ? ` · ${cityLabel}` : ""}
                      {reqVenue?.phone ? ` · ${reqVenue.phone}` : ""}
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      Solicitante: {String(meta.full_name ?? reqUser.email ?? "Usuario")} ·{" "}
                      {reqUser.email}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <AdminVenueRequestControls userId={reqUser.id} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Complejos registrados ({venues.length}) · Cobrado últ. 50:{" "}
            {formatARS(totalRevenue)}
          </span>
        </div>

        {venues.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted">
            No hay complejos registrados todavía.
          </p>
        ) : (
          <ul className="divide-y divide-line">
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
                <li
                  key={venue.id}
                  className="flex flex-col gap-3 px-3.5 py-3 transition-colors hover:bg-surface-raised/60 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-foreground">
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

                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-foreground-secondary">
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
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function AdminStat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}
