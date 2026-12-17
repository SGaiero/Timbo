import { isSupabaseConfigured } from "@/core/config/env";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type VenueStatus = Database["public"]["Enums"]["venue_status"];
type FootballFormat = Database["public"]["Enums"]["football_format"];
type CourtSurface = Database["public"]["Enums"]["court_surface"];

export type VenueListItem = {
  id: string;
  name: string;
  slug: string;
  address: string;
  cityName: string;
  coverUrl: string | null;
  status: VenueStatus;
  formats: FootballFormat[];
  minPrice: number | null;
  hasCovered: boolean;
};

export type VenueFilters = {
  query?: string;
  cityId?: number;
  format?: FootballFormat;
  surface?: CourtSurface;
  covered?: boolean;
  maxPrice?: number;
};

export type CourtRate = {
  id: string;
  weekday: number | null;
  startsAt: string;
  endsAt: string;
  pricePerHour: number;
};

export type CourtAvailability = {
  id: string;
  weekday: number;
  opensAt: string;
  closesAt: string;
  slotMinutes: number;
};

export type VenueCourt = {
  id: string;
  venueId: string;
  name: string;
  format: FootballFormat;
  surface: CourtSurface;
  isCovered: boolean;
  isActive: boolean;
  sortOrder: number;
  photoUrl: string | null;
  rates: CourtRate[];
  availability: CourtAvailability[];
};

export type VenueDetail = {
  id: string;
  name: string;
  slug: string;
  address: string;
  description: string | null;
  phone: string | null;
  coverUrl: string | null;
  cityId: number;
  cityName: string;
  status: VenueStatus;
  activeUntil: string | null;
  autoConfirm: boolean;
  cancellationHours: number;
  depositPercent: number;
  mpConnected: boolean;
  courts: VenueCourt[];
};

export type MyVenue = {
  id: string;
  name: string;
  slug: string;
  status: VenueStatus;
  activeUntil: string | null;
  address: string;
  cityId: number;
  autoConfirm: boolean;
  mpConnected: boolean;
  role: "owner" | "manager";
};

const FORMAT_ORDER: Record<FootballFormat, number> = {
  f5: 1,
  f7: 2,
  f8: 3,
  f11: 4,
};

export async function listActiveVenues(
  filters: VenueFilters = {},
): Promise<VenueListItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    let request = supabase
      .from("venues")
      .select(
        "id,name,slug,address,cover_url,status,city_id,cities(name),courts(id,format,surface,is_covered,is_active,court_rates(price_per_hour))",
      )
      .eq("status", "active")
      .order("name", { ascending: true })
      .limit(60);

    const term = filters.query?.trim();
    if (term) request = request.ilike("name", `%${term}%`);
    if (filters.cityId && Number.isFinite(filters.cityId)) {
      request = request.eq("city_id", filters.cityId);
    }

    const { data, error } = await request;
    if (error || !data) return [];

    const hasCourtFilter = Boolean(
      filters.format ||
        filters.surface ||
        filters.covered ||
        (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)),
    );

    const items: VenueListItem[] = [];

    for (const venue of data) {
      const activeCourts = (venue.courts ?? []).filter((court) => court.is_active);

      if (hasCourtFilter) {
        const matchingCourt = activeCourts.some((court) => {
          if (filters.format && court.format !== filters.format) return false;
          if (filters.surface && court.surface !== filters.surface) return false;
          if (filters.covered && !court.is_covered) return false;
          if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
            const prices = (court.court_rates ?? []).map((rate) => rate.price_per_hour);
            if (prices.length === 0 || Math.min(...prices) > filters.maxPrice) {
              return false;
            }
          }
          return true;
        });
        if (!matchingCourt) continue;
      }

      const formats = Array.from(
        new Set(activeCourts.map((court) => court.format)),
      ).sort((a, b) => FORMAT_ORDER[a] - FORMAT_ORDER[b]);

      const allPrices = activeCourts.flatMap((court) =>
        (court.court_rates ?? []).map((rate) => rate.price_per_hour),
      );
      const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : null;
      const hasCovered = activeCourts.some((court) => court.is_covered);

      items.push({
        id: venue.id,
        name: venue.name,
        slug: venue.slug,
        address: venue.address,
        cityName: venue.cities?.name ?? "",
        coverUrl: venue.cover_url ?? null,
        status: venue.status,
        formats,
        minPrice,
        hasCovered,
      });
    }

    return items;
  } catch {
    return [];
  }
}

export async function getVenueBySlug(slug: string): Promise<VenueDetail | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const { data: venue, error } = await supabase
      .from("venues")
      .select(
        "id,name,slug,address,description,phone,cover_url,city_id,status,active_until,auto_confirm,cancellation_hours,deposit_percent,mp_connected,cities(name)",
      )
      .eq("slug", slug)
      .maybeSingle();

    if (error || !venue) return null;
    return withCourts(supabase, venue);
  } catch {
    return null;
  }
}

export async function getVenueById(id: string): Promise<VenueDetail | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const { data: venue, error } = await supabase
      .from("venues")
      .select(
        "id,name,slug,address,description,phone,cover_url,city_id,status,active_until,auto_confirm,cancellation_hours,deposit_percent,mp_connected,cities(name)",
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !venue) return null;
    return withCourts(supabase, venue);
  } catch {
    return null;
  }
}

type VenueRow = {
  id: string;
  name: string;
  slug: string;
  address: string;
  description: string | null;
  phone: string | null;
  cover_url: string | null;
  city_id: number;
  status: VenueStatus;
  active_until: string | null;
  auto_confirm: boolean;
  cancellation_hours: number;
  deposit_percent: number;
  mp_connected: boolean;
  cities: { name: string } | null;
};

async function withCourts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  venue: VenueRow,
): Promise<VenueDetail> {
  const { data: courts } = await supabase
    .from("courts")
    .select("id,name,format,surface,is_covered,is_active,sort_order,photo_url")
    .eq("venue_id", venue.id)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const courtIds = (courts ?? []).map((court) => court.id);

  if (courtIds.length === 0) {
    return {
      id: venue.id,
      name: venue.name,
      slug: venue.slug,
      address: venue.address,
      description: venue.description,
      phone: venue.phone,
      coverUrl: venue.cover_url,
      cityId: venue.city_id,
      cityName: venue.cities?.name ?? "",
      status: venue.status,
      activeUntil: venue.active_until,
      autoConfirm: venue.auto_confirm,
      cancellationHours: venue.cancellation_hours,
      depositPercent: venue.deposit_percent ?? 100,
      mpConnected: venue.mp_connected,
      courts: [],
    };
  }

  const [ratesResult, availabilityResult] = await Promise.all([
    supabase
      .from("court_rates")
      .select("id,court_id,weekday,starts_at,ends_at,price_per_hour")
      .in("court_id", courtIds)
      .order("weekday", { ascending: true, nullsFirst: true }),
    supabase
      .from("court_availability")
      .select("id,court_id,weekday,opens_at,closes_at,slot_minutes")
      .in("court_id", courtIds)
      .order("weekday", { ascending: true })
      .order("opens_at", { ascending: true }),
  ]);

  return {
    id: venue.id,
    name: venue.name,
    slug: venue.slug,
    address: venue.address,
    description: venue.description,
    phone: venue.phone,
    coverUrl: venue.cover_url,
    cityId: venue.city_id,
    cityName: venue.cities?.name ?? "",
    status: venue.status,
    activeUntil: venue.active_until,
    autoConfirm: venue.auto_confirm,
    cancellationHours: venue.cancellation_hours,
    depositPercent: venue.deposit_percent ?? 100,
    mpConnected: venue.mp_connected,
    courts: (courts ?? []).map((court) => ({
      id: court.id,
      venueId: venue.id,
      name: court.name,
      format: court.format,
      surface: court.surface,
      isCovered: court.is_covered,
      isActive: court.is_active,
      sortOrder: court.sort_order,
      photoUrl: court.photo_url,
      rates: (ratesResult.data ?? [])
        .filter((rate) => rate.court_id === court.id)
        .map((rate) => ({
          id: rate.id,
          weekday: rate.weekday,
          startsAt: rate.starts_at,
          endsAt: rate.ends_at,
          pricePerHour: rate.price_per_hour,
        })),
      availability: (availabilityResult.data ?? [])
        .filter((slot) => slot.court_id === court.id)
        .map((slot) => ({
          id: slot.id,
          weekday: slot.weekday,
          opensAt: slot.opens_at,
          closesAt: slot.closes_at,
          slotMinutes: slot.slot_minutes,
        })),
    })),
  };
}

export type VenueStaffMember = {
  profileId: string;
  fullName: string;
  role: "owner" | "manager";
  since: string;
};

export async function listVenueStaff(venueId: string): Promise<VenueStaffMember[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("venue_staff")
      .select("profile_id,staff_role,created_at")
      .eq("venue_id", venueId)
      .order("created_at", { ascending: true });

    if (error || !data || data.length === 0) return [];

    const { data: profiles } = await supabase
      .from("public_profiles")
      .select("id,full_name")
      .in(
        "id",
        data.map((row) => row.profile_id),
      );

    const names = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));

    return data.map((row) => ({
      profileId: row.profile_id,
      fullName: names.get(row.profile_id) ?? "Sin nombre",
      role: row.staff_role,
      since: row.created_at,
    }));
  } catch {
    return [];
  }
}

export async function listMyVenues(): Promise<MyVenue[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("venue_staff")
      .select("staff_role,venues(id,name,slug,status,active_until,address,city_id,auto_confirm,mp_connected)")
      .eq("profile_id", user.id);

    if (error || !data) return [];

    return data
      .filter((row) => row.venues !== null)
      .map((row) => ({
        id: row.venues!.id,
        name: row.venues!.name,
        slug: row.venues!.slug,
        status: row.venues!.status,
        activeUntil: row.venues!.active_until,
        address: row.venues!.address,
        cityId: row.venues!.city_id,
        autoConfirm: row.venues!.auto_confirm,
        mpConnected: row.venues!.mp_connected,
        role: row.staff_role,
      }));
  } catch {
    return [];
  }
}

export type VenueMercadoPagoInfo = {
  connectionType: "oauth" | "token";
  mpNickname: string | null;
  mpEmail: string | null;
  updatedAt: string;
};

export async function getVenueMercadoPagoAccount(
  venueId: string,
): Promise<VenueMercadoPagoInfo | null> {
  if (!isSupabaseConfigured || !getServiceRoleKey()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: staff } = await supabase
      .from("venue_staff")
      .select("staff_role")
      .eq("venue_id", venueId)
      .eq("profile_id", user.id)
      .maybeSingle();
    if (!staff) return null;

    const admin = createAdminClient();
    const { data } = await admin
      .from("venue_mercadopago_accounts")
      .select("connection_type,mp_nickname,mp_email,updated_at")
      .eq("venue_id", venueId)
      .maybeSingle();

    if (!data) return null;
    return {
      connectionType: data.connection_type === "oauth" ? "oauth" : "token",
      mpNickname: data.mp_nickname,
      mpEmail: data.mp_email,
      updatedAt: data.updated_at,
    };
  } catch {
    return null;
  }
}
