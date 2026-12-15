"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { businessMessage } from "@/core/errors/business-errors";
import { err, ok, type Result } from "@/core/result/result";
import {
  searchPlayersForFriend,
  type FriendSearchResult,
} from "@/features/friends/data/queries";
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
  const { error } = await supabase.rpc("respond_friend_request", {
    p_friendship_id: friendshipId,
    p_accept: accept,
  });

  if (error) return err(businessMessage(error));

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
