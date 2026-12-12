import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

export type UserBookingNotification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  createdAt: string;
};

export async function listUnreadBookingNotifications(): Promise<
  UserBookingNotification[]
> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("user_notifications")
      .select("id,kind,title,body,href,created_at")
      .eq("profile_id", user.id)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      href: row.href,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
