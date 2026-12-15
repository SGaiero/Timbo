import { isSupabaseConfigured } from "@/core/config/env";
import type { Database } from "@/types/database.types";
import { createClient } from "@/lib/supabase/server";

type BookingStatus = Database["public"]["Enums"]["booking_status"];
type FootballFormat = Database["public"]["Enums"]["football_format"];
export type BookingPaymentStatus =
  | "none"
  | "pending"
  | "partial"
  | "approved"
  | "rejected"
  | "refunded";

export type BookingListItem = {
  id: string;
  courtId: string;
  courtName: string;
  courtFormat: FootballFormat;
  venueId: string;
  venueName: string;
  venueSlug: string;
  venueCityId: number | null;
  venueCityName: string;
  venueMpConnected: boolean;
  venueDepositPercent: number;
  teamId: string | null;
  teamName: string | null;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  priceTotal: number;
  paymentStatus: BookingPaymentStatus;
  paidAmount: number | null;
  paidAt: string | null;
  venuePaidAmount: number | null;
  venuePaidAt: string | null;
  seriesId: string | null;
  notes: string | null;
  venueCancellationHours: number;
};

export type BookingDetail = BookingListItem & {
  venueAddress: string;
  venueCity: string;
  venuePhone: string | null;
  venueCancellationHours: number;
  createdAt: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
  holdExpiresAt: string | null;
};

const BOOKING_SELECT =
  "id,court_id,team_id,starts_at,ends_at,status,price_total,payment_status,paid_amount,paid_at,venue_paid_amount,venue_paid_at,series_id,notes,teams(name),courts(name,format,venue_id,venues(id,name,slug,mp_connected,deposit_percent,cancellation_hours,cities(id,name)))";

const BOOKING_DETAIL_SELECT =
  "id,court_id,team_id,starts_at,ends_at,status,price_total,payment_status,paid_amount,paid_at,venue_paid_amount,venue_paid_at,series_id,notes,hold_expires_at,created_at,cancelled_at,cancellation_reason,teams(name),courts(name,format,venue_id,venues(id,name,slug,address,phone,mp_connected,deposit_percent,cancellation_hours,cities(id,name)))";

type BookingRow = {
  id: string;
  court_id: string;
  team_id: string | null;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  price_total: number;
  payment_status: string;
  paid_amount: number | null;
  paid_at: string | null;
  venue_paid_amount: number | null;
  venue_paid_at: string | null;
  series_id: string | null;
  notes: string | null;
  teams: { name: string } | null;
  courts: {
    name: string;
    format: FootballFormat;
    venue_id: string;
    venues: {
      id?: string;
      name: string;
      slug: string;
      mp_connected?: boolean;
      deposit_percent?: number;
      cancellation_hours: number;
      cities?: { id: number; name: string } | null;
    } | null;
  } | null;
};

function normalizePaymentStatus(value: string | null | undefined): BookingPaymentStatus {
  if (
    value === "pending" ||
    value === "partial" ||
    value === "approved" ||
    value === "rejected" ||
    value === "refunded"
  ) {
    return value;
  }
  return "none";
}

function mapBooking(row: BookingRow): BookingListItem {
  return {
    id: row.id,
    courtId: row.court_id,
    courtName: row.courts?.name ?? "Cancha",
    courtFormat: row.courts?.format ?? "f5",
    venueId: row.courts?.venues?.id ?? row.courts?.venue_id ?? "",
    venueName: row.courts?.venues?.name ?? "Complejo",
    venueSlug: row.courts?.venues?.slug ?? "",
    venueCityId: row.courts?.venues?.cities?.id ?? null,
    venueCityName: row.courts?.venues?.cities?.name ?? "",
    venueMpConnected: Boolean(row.courts?.venues?.mp_connected),
    venueDepositPercent: row.courts?.venues?.deposit_percent ?? 100,
    teamId: row.team_id,
    teamName: row.teams?.name ?? null,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    priceTotal: row.price_total,
    paymentStatus: normalizePaymentStatus(row.payment_status),
    paidAmount: row.paid_amount,
    paidAt: row.paid_at,
    venuePaidAmount: row.venue_paid_amount,
    venuePaidAt: row.venue_paid_at,
    seriesId: row.series_id,
    notes: row.notes,
    venueCancellationHours: row.courts?.venues?.cancellation_hours ?? 0,
  };
}

export async function listMyBookings(): Promise<BookingListItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("bookings")
      .select(BOOKING_SELECT)
      .eq("profile_id", user.id)
      .order("starts_at", { ascending: false })
      .limit(60);

    if (error || !data) return [];

    return (data as BookingRow[]).map(mapBooking);
  } catch {
    return [];
  }
}

type BookingDetailRow = {
  id: string;
  court_id: string;
  team_id: string | null;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  price_total: number;
  payment_status: string;
  paid_amount: number | null;
  paid_at: string | null;
  venue_paid_amount: number | null;
  venue_paid_at: string | null;
  series_id: string | null;
  notes: string | null;
  hold_expires_at: string | null;
  created_at: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  teams: { name: string } | null;
  courts: {
    name: string;
    format: FootballFormat;
    venue_id: string;
    venues: {
      id: string;
      name: string;
      slug: string;
      address: string;
      phone: string | null;
      mp_connected: boolean;
      deposit_percent: number;
      cancellation_hours: number;
      cities: { id: number; name: string } | null;
    } | null;
  } | null;
};

export async function getBookingById(id: string): Promise<BookingDetail | null> {
  if (!isSupabaseConfigured) return null;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select(BOOKING_DETAIL_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;

    const row = data as BookingDetailRow;

    return {
      ...mapBooking(row),
      venueAddress: row.courts?.venues?.address ?? "",
      venueCity: row.courts?.venues?.cities?.name ?? "",
      venuePhone: row.courts?.venues?.phone ?? null,
      venueCancellationHours: row.courts?.venues?.cancellation_hours ?? 0,
      createdAt: row.created_at,
      cancelledAt: row.cancelled_at,
      cancellationReason: row.cancellation_reason,
      holdExpiresAt: row.hold_expires_at,
    };
  } catch {
    return null;
  }
}

/** Reservas vigentes de un equipo (para vincular a un desafío). */
export async function listTeamBookings(teamId: string): Promise<BookingListItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select(BOOKING_SELECT)
      .eq("team_id", teamId)
      .in("status", ["pending", "confirmed"])
      .order("starts_at", { ascending: true })
      .limit(30);

    if (error || !data) return [];

    return (data as BookingRow[]).map(mapBooking);
  } catch {
    return [];
  }
}

/** Reservas de todas las canchas de un complejo (panel del complejo). */
export type VenueBookingListItem = BookingListItem & {
  playerName: string | null;
  playerPhone: string | null;
};

type BookingContact = { fullName: string | null; phone: string | null };

async function getBookingContacts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookingIds: string[],
): Promise<Map<string, BookingContact>> {
  if (bookingIds.length === 0) return new Map();

  const { data, error } = await supabase.rpc("booking_contacts", {
    p_booking_ids: bookingIds,
  });

  if (error || !data) return new Map();

  return new Map(
    data.map((row) => [
      row.booking_id,
      { fullName: row.full_name, phone: row.phone },
    ]),
  );
}

const VENUE_BOOKING_SELECT =
  "id,court_id,team_id,starts_at,ends_at,status,price_total,payment_status,paid_amount,paid_at,venue_paid_amount,venue_paid_at,series_id,notes,teams(name),courts!inner(name,format,venue_id,venues(id,name,slug,mp_connected,deposit_percent,cancellation_hours))";

export async function listVenueBookings(
  venueId: string,
): Promise<VenueBookingListItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select(VENUE_BOOKING_SELECT)
      .eq("courts.venue_id", venueId)
      .order("starts_at", { ascending: false })
      .limit(120);

    if (error || !data) return [];

    const bookings = (data as BookingRow[]).map(mapBooking);
    const contacts = await getBookingContacts(
      supabase,
      bookings.map((booking) => booking.id),
    );

    return bookings.map((booking) => ({
      ...booking,
      playerName: contacts.get(booking.id)?.fullName ?? null,
      playerPhone: contacts.get(booking.id)?.phone ?? null,
    }));
  } catch {
    return [];
  }
}

/** Reservas de un complejo que se solapan con un rango (para la agenda diaria). */
export async function listVenueBookingsBetween(
  venueId: string,
  fromIso: string,
  toIso: string,
): Promise<VenueBookingListItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select(VENUE_BOOKING_SELECT)
      .eq("courts.venue_id", venueId)
      .lt("starts_at", toIso)
      .gt("ends_at", fromIso)
      .order("starts_at", { ascending: true })
      .limit(300);

    if (error || !data) return [];

    const bookings = (data as BookingRow[]).map(mapBooking);
    const contacts = await getBookingContacts(
      supabase,
      bookings.map((booking) => booking.id),
    );

    return bookings.map((booking) => ({
      ...booking,
      playerName: contacts.get(booking.id)?.fullName ?? null,
      playerPhone: contacts.get(booking.id)?.phone ?? null,
    }));
  } catch {
    return [];
  }
}

export async function countMyPendingVenueBookings(): Promise<number> {
  if (!isSupabaseConfigured) return 0;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return 0;

    const { data: staffRows } = await supabase
      .from("venue_staff")
      .select("venue_id")
      .eq("profile_id", user.id);

    const venueIds = (staffRows ?? []).map((row) => row.venue_id);
    if (venueIds.length === 0) return 0;

    const { count, error } = await supabase
      .from("bookings")
      .select("id,courts!inner(venue_id)", { count: "exact", head: true })
      .in("courts.venue_id", venueIds)
      .eq("status", "pending");

    if (error || count === null) return 0;
    return count;
  } catch {
    return 0;
  }
}

export type VenueBlackout = {
  id: string;
  courtId: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
};

/** Bloqueos de agenda de un complejo en un rango. */
export async function listVenueBlackoutsBetween(
  venueId: string,
  fromIso: string,
  toIso: string,
): Promise<VenueBlackout[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("court_blackouts")
      .select("id,court_id,starts_at,ends_at,reason,courts!inner(venue_id)")
      .eq("courts.venue_id", venueId)
      .lt("starts_at", toIso)
      .gt("ends_at", fromIso)
      .order("starts_at", { ascending: true });

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      courtId: row.court_id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      reason: row.reason,
    }));
  } catch {
    return [];
  }
}
