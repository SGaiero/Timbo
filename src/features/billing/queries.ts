import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

export type VenuePaymentItem = {
  id: string;
  provider: string;
  amount: number;
  status: string;
  daysGranted: number;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string;
};

export async function listVenuePayments(
  venueId: string,
): Promise<VenuePaymentItem[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("venue_payments")
      .select(
        "id,provider,amount,status,days_granted,period_start,period_end,created_at",
      )
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false })
      .limit(12);

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      provider: row.provider,
      amount: row.amount,
      status: row.status,
      daysGranted: row.days_granted,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
