"use server";

import { revalidatePath } from "next/cache";
import { businessMessage } from "@/core/errors/business-errors";
import { err, ok, type Result } from "@/core/result/result";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationRead(
  notificationId: string,
): Promise<Result<null>> {
  if (!notificationId) return err("Notificación inválida.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { error } = await supabase
    .from("user_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("profile_id", user.id)
    .is("read_at", null);

  if (error) return err(businessMessage(error));

  revalidatePath("/", "layout");
  return ok(null);
}

export async function markAllNotificationsRead(): Promise<Result<null>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { error } = await supabase
    .from("user_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", user.id)
    .is("read_at", null);

  if (error) return err(businessMessage(error));

  revalidatePath("/", "layout");
  return ok(null);
}
