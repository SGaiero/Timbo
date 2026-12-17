import { isSupabaseConfigured } from "@/core/config/env";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;

export async function listVenueGalleryUrls(venueId: string): Promise<string[]> {
  if (!isSupabaseConfigured || !venueId) return [];
  try {
    const client = getServiceRoleKey()
      ? createAdminClient()
      : await createClient();

    const { data, error } = await client.storage
      .from("venues")
      .list(`${venueId}/gallery`, {
        limit: 40,
        sortBy: { column: "name", order: "desc" },
      });

    if (error || !data) return [];

    return data
      .filter((item) => item.name && IMAGE_EXT_RE.test(item.name))
      .map((item) => {
        const { data: publicData } = client.storage
          .from("venues")
          .getPublicUrl(`${venueId}/gallery/${item.name}`);
        return publicData.publicUrl;
      });
  } catch {
    return [];
  }
}
