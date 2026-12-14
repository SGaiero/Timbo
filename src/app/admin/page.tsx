import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile } from "@/core/auth/session";
import { listCities } from "@/features/profile/data/queries";
import {
  AdminWorkspace,
  type AdminRequestItem,
  type AdminUserItem,
  type AdminVenueItem,
} from "@/features/venues/components/admin-workspace";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administración · Timbo." };

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) {
    redirect("/inicio");
  }

  const hasServiceKey = Boolean(getServiceRoleKey());
  const db = hasServiceKey ? createAdminClient() : await createClient();

  const [venuesRes, courtsRes, bookingsRes, profilesRes, cities, usersRes] =
    await Promise.all([
      db
        .from("venues")
        .select("id,name,slug,address,phone,status,mp_connected,created_at,cities(name)")
        .order("created_at", { ascending: false }),
      db.from("courts").select("id,venue_id").eq("is_active", true),
      db.from("bookings").select("id,court_id,status"),
      db
        .from("profiles")
        .select("id,full_name,account_type,is_admin,created_at,cities(name)")
        .order("created_at", { ascending: false }),
      listCities(),
      hasServiceKey
        ? createAdminClient().auth.admin.listUsers({ perPage: 200 })
        : Promise.resolve({ data: { users: [] }, error: null }),
    ]);

  const venuesRaw = venuesRes.data ?? [];
  const courtsRaw = courtsRes.data ?? [];
  const bookingsRaw = bookingsRes.data ?? [];
  const profilesRaw = profilesRes.data ?? [];
  const authUsers = usersRes.data?.users ?? [];
  const cityById = new Map(cities.map((c) => [c.id, c.label]));

  const courtsByVenue = new Map<string, number>();
  const venueByCourt = new Map<string, string>();
  for (const court of courtsRaw) {
    courtsByVenue.set(court.venue_id, (courtsByVenue.get(court.venue_id) ?? 0) + 1);
    venueByCourt.set(court.id, court.venue_id);
  }

  const bookingsByVenue = new Map<string, number>();
  for (const booking of bookingsRaw) {
    const venueId = venueByCourt.get(booking.court_id);
    if (venueId) {
      bookingsByVenue.set(venueId, (bookingsByVenue.get(venueId) ?? 0) + 1);
    }
  }

  const requests: AdminRequestItem[] = authUsers
    .filter(
      (u) =>
        u.user_metadata?.venue_approval === "pending" ||
        u.user_metadata?.venue_approval === "rejected",
    )
    .sort((a, b) => {
      const aPending = a.user_metadata?.venue_approval === "pending" ? 0 : 1;
      const bPending = b.user_metadata?.venue_approval === "pending" ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    })
    .map((reqUser) => {
      const meta = reqUser.user_metadata ?? {};
      const reqVenue = meta.requested_venue as
        | {
            name?: string;
            address?: string;
            cityId?: number;
            phone?: string;
          }
        | undefined;
      return {
        userId: reqUser.id,
        email: reqUser.email ?? "",
        fullName: String(meta.full_name ?? reqUser.email ?? "Usuario"),
        approvalStatus:
          meta.venue_approval === "rejected" ? "rejected" : "pending",
        venueName: reqVenue?.name ?? "Complejo sin nombre",
        address: reqVenue?.address ?? "Sin dirección",
        cityLabel: reqVenue?.cityId ? (cityById.get(reqVenue.cityId) ?? null) : null,
        phone: reqVenue?.phone ?? null,
        createdAt: reqUser.created_at,
      };
    });

  const venues: AdminVenueItem[] = venuesRaw.map((venue) => ({
    id: venue.id,
    name: venue.name,
    slug: venue.slug,
    address: venue.address,
    cityName:
      venue.cities && !Array.isArray(venue.cities) ? venue.cities.name : null,
    phone: venue.phone,
    status: venue.status,
    mpConnected: venue.mp_connected,
    courtCount: courtsByVenue.get(venue.id) ?? 0,
    bookingCount: bookingsByVenue.get(venue.id) ?? 0,
    createdAt: venue.created_at,
  }));

  const emailByUserId = new Map(authUsers.map((u) => [u.id, u.email ?? ""]));
  const users: AdminUserItem[] = profilesRaw.map((p) => ({
    id: p.id,
    fullName: p.full_name,
    email: emailByUserId.get(p.id) ?? "Sin email",
    accountType: p.account_type,
    isAdmin: p.is_admin,
    cityName: p.cities && !Array.isArray(p.cities) ? p.cities.name : null,
    createdAt: p.created_at,
  }));

  const pendingCount = requests.filter((r) => r.approvalStatus === "pending").length;
  const activeCount = venues.filter((v) => v.status === "active").length;
  const confirmedBookings = bookingsRaw.filter((b) =>
    ["confirmed", "completed"].includes(b.status),
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administración"
        description="Aprobá solicitudes de complejos, moderá los publicados y gestioná usuarios."
      />

      {!hasServiceKey ? (
        <FormAlert
          status="error"
          message="Falta SUPABASE_SERVICE_ROLE_KEY en el servidor: solo ves los complejos publicados o propios."
        />
      ) : null}

      <section className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-4 sm:divide-y-0">
        <AdminStat label="Solicitudes" value={pendingCount} />
        <AdminStat
          label="Complejos"
          value={`${activeCount}/${venues.length}`}
          hint="publicados"
        />
        <AdminStat
          label="Reservas"
          value={bookingsRaw.length}
          hint={`${confirmedBookings} confirmadas`}
        />
        <AdminStat label="Usuarios" value={users.length} />
      </section>

      <AdminWorkspace
        requests={requests}
        venues={venues}
        users={users}
        currentUserId={profile.id}
      />
    </div>
  );
}

function AdminStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <div className="mt-1 flex items-baseline gap-2">
        <p className="text-xl font-semibold tabular-nums text-foreground">
          {value}
        </p>
        {hint ? <span className="text-[11px] text-muted">{hint}</span> : null}
      </div>
    </div>
  );
}
