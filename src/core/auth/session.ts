import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

export async function getSessionUser(): Promise<User | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

export type AccountType = "player" | "venue";

export type CurrentProfile = {
  id: string;
  fullName: string;
  phone: string | null;
  cityId: number | null;
  avatarUrl: string | null;
  accountType: AccountType | null;
  isAdmin: boolean;
};

/** Página inicial según el tipo de cuenta. */
export function homeFor(accountType: AccountType | null): string {
  return accountType === "venue" ? "/panel" : "/inicio";
}

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await supabase
      .from("profiles")
      .select("id,full_name,phone,city_id,avatar_url,account_type,is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!data) return null;
    return {
      id: data.id,
      fullName: data.full_name,
      phone: data.phone,
      cityId: data.city_id,
      avatarUrl: data.avatar_url,
      accountType: data.account_type ?? null,
      isAdmin: data.is_admin,
    };
  } catch {
    return null;
  }
}
