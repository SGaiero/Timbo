import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

export type FriendItem = {
  friendshipId: string;
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  cityName: string;
};

export type FriendRequestItem = {
  friendshipId: string;
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  cityName: string;
  direction: "incoming" | "outgoing";
  createdAt: string;
};

export type FriendSearchResult = {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  cityName: string;
  friendshipId: string | null;
  friendshipStatus: string | null;
  isRequester: boolean;
};

type ProfileBrief = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  city_id: number | null;
};

async function loadProfileMap(
  supabase: Awaited<ReturnType<typeof createClient>>,
  profileIds: string[],
): Promise<Map<string, { fullName: string; avatarUrl: string | null; cityName: string }>> {
  if (profileIds.length === 0) return new Map();

  const { data: profiles } = await supabase
    .from("public_profiles")
    .select("id,full_name,avatar_url,city_id")
    .in("id", profileIds);

  const rows = (profiles ?? []) as ProfileBrief[];
  const cityIds = Array.from(
    new Set(rows.map((p) => p.city_id).filter((id): id is number => typeof id === "number")),
  );

  const cityMap = new Map<number, string>();
  if (cityIds.length > 0) {
    const { data: cities } = await supabase
      .from("cities")
      .select("id,name")
      .in("id", cityIds);
    for (const c of cities ?? []) {
      cityMap.set(c.id, c.name);
    }
  }

  return new Map(
    rows.map((p) => [
      p.id,
      {
        fullName: p.full_name,
        avatarUrl: p.avatar_url,
        cityName: p.city_id ? cityMap.get(p.city_id) ?? "" : "",
      },
    ]),
  );
}

export async function listMyFriends(): Promise<FriendItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("friendships")
      .select("id,requester_id,addressee_id")
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error || !data || data.length === 0) return [];

    const otherIds = data.map((row) =>
      row.requester_id === user.id ? row.addressee_id : row.requester_id,
    );
    const profiles = await loadProfileMap(supabase, otherIds);

    return data
      .map((row) => {
        const otherId =
          row.requester_id === user.id ? row.addressee_id : row.requester_id;
        const profile = profiles.get(otherId);
        return {
          friendshipId: row.id,
          profileId: otherId,
          fullName: profile?.fullName ?? "Jugador",
          avatarUrl: profile?.avatarUrl ?? null,
          cityName: profile?.cityName ?? "",
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));
  } catch {
    return [];
  }
}

export async function listFriendRequests(): Promise<FriendRequestItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("friendships")
      .select("id,requester_id,addressee_id,created_at")
      .eq("status", "pending")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) return [];

    const otherIds = data.map((row) =>
      row.requester_id === user.id ? row.addressee_id : row.requester_id,
    );
    const profiles = await loadProfileMap(supabase, otherIds);

    return data.map((row) => {
      const isOutgoing = row.requester_id === user.id;
      const otherId = isOutgoing ? row.addressee_id : row.requester_id;
      const profile = profiles.get(otherId);
      return {
        friendshipId: row.id,
        profileId: otherId,
        fullName: profile?.fullName ?? "Jugador",
        avatarUrl: profile?.avatarUrl ?? null,
        cityName: profile?.cityName ?? "",
        direction: isOutgoing ? "outgoing" : "incoming",
        createdAt: row.created_at,
      };
    });
  } catch {
    return [];
  }
}

export async function searchPlayersForFriend(
  query: string,
): Promise<FriendSearchResult[]> {
  if (!isSupabaseConfigured) return [];
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("search_players_for_friend", {
      p_query: trimmed,
    });

    if (error || !data) return [];

    return data.map((row) => ({
      profileId: row.profile_id,
      fullName: row.full_name,
      avatarUrl: row.avatar_url,
      cityName: row.city_name,
      friendshipId: row.friendship_id,
      friendshipStatus: row.friendship_status,
      isRequester: row.is_requester,
    }));
  } catch {
    return [];
  }
}
