import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

export type CityOption = {
  id: number;
  label: string;
};

export async function listCities(): Promise<CityOption[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("cities")
      .select("id,name,provinces(name)")
      .order("name", { ascending: true })
      .limit(200);

    if (error || !data) return [];

    return data.map((city) => ({
      id: city.id,
      label: `${city.name} · ${city.provinces?.name ?? ""}`.trim(),
    }));
  } catch {
    return [];
  }
}
