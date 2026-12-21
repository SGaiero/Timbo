"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/core/auth/session";
import { businessMessage } from "@/core/errors/business-errors";
import { err, ok, type Result } from "@/core/result/result";
import {
  searchPlayersForFriend,
  type FriendSearchResult,
} from "@/features/friends/data/queries";
import { notifyUsersWithPush } from "@/features/notifications/service";
import { createClient } from "@/lib/supabase/server";

function revalidateFriends() {
  revalidatePath("/amigos");
  revalidatePath("/equipos");
  revalidatePath("/inicio");
}

export async function searchFriendCandidates(
  query: string,
): Promise<FriendSearchResult[]> {
  return searchPlayersForFriend(query);
}

export async function sendFriendRequest(
  targetId: string,
): Promise<Result<{ status: string; id: string }>> {
  if (!z.string().uuid().safeParse(targetId).success) {
    return err("Jugador inválido.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_friend_request", {
    p_target_id: targetId,
  });

  if (error) return err(businessMessage(error));
  if (!data) return err("No pudimos enviar la solicitud.");

  const me = await getCurrentProfile();
  const senderName = me?.fullName?.trim() || "Un jugador";

  if (data.status === "pending") {
    await notifyUsersWithPush({
      profileIds: [targetId],
      kind: "friend_request",
      title: "Nueva solicitud de amistad",
      body: `${senderName} te envió una solicitud de amistad`,
      href: "/amigos",
    });
  } else if (data.status === "accepted") {
    await notifyUsersWithPush({
      profileIds: [targetId],
      kind: "friend_accepted",
      title: "¡Ahora son amigos!",
      body: `${senderName} aceptó tu solicitud de amistad`,
      href: "/amigos",
    });
  }

  revalidateFriends();
  return ok({ status: data.status, id: data.id });
}

export async function respondFriendRequest(
  friendshipId: string,
  accept: boolean,
): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(friendshipId).success) {
    return err("Solicitud inválida.");
  }

  const supabase = await createClient();
  const { data: friendship } = accept
    ? await supabase
        .from("friendships")
        .select("requester_id")
        .eq("id", friendshipId)
        .maybeSingle()
    : { data: null };

  const { error } = await supabase.rpc("respond_friend_request", {
    p_friendship_id: friendshipId,
    p_accept: accept,
  });

  if (error) return err(businessMessage(error));

  if (accept && friendship?.requester_id) {
    const me = await getCurrentProfile();
    const accepterName = me?.fullName?.trim() || "Un jugador";
    await notifyUsersWithPush({
      profileIds: [friendship.requester_id],
      kind: "friend_accepted",
      title: "Solicitud de amistad aceptada",
      body: `${accepterName} aceptó tu solicitud de amistad`,
      href: "/amigos",
    });
  }

  revalidateFriends();
  return ok(null);
}

export async function removeFriend(friendshipId: string): Promise<Result<null>> {
  if (!z.string().uuid().safeParse(friendshipId).success) {
    return err("Vínculo inválido.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_friend", {
    p_friendship_id: friendshipId,
  });

  if (error) return err(businessMessage(error));

  revalidateFriends();
  return ok(null);
}
