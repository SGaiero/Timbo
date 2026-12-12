"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/core/forms/form-state";
import { businessMessage } from "@/core/errors/business-errors";
import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ingresá tu nombre")
    .max(80, "Máximo 80 caracteres"),
  phone: z
    .string()
    .trim()
    .max(30, "Teléfono demasiado largo")
    .optional()
    .or(z.literal("")),
  cityId: z.coerce.number().int().positive("Elegí una ciudad"),
  accountType: z.enum(["player", "venue"]).optional(),
});

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function updateProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? undefined,
    cityId: formData.get("cityId"),
    accountType: formData.get("accountType") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const avatar = formData.get("avatar");
  const avatarFile = avatar instanceof File && avatar.size > 0 ? avatar : null;

  if (avatarFile) {
    if (!AVATAR_TYPES[avatarFile.type]) {
      return {
        status: "error",
        message: "La foto tiene que ser JPG, PNG o WebP.",
      };
    }
    if (avatarFile.size > MAX_AVATAR_BYTES) {
      return { status: "error", message: "La foto no puede superar los 2 MB." };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Iniciá sesión para continuar." };

  let avatarUrl: string | null = null;

  if (avatarFile) {
    const extension = AVATAR_TYPES[avatarFile.type]!;
    const path = `${user.id}/avatar-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatarFile, {
        contentType: avatarFile.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return { status: "error", message: businessMessage(uploadError) };
    }

    const { data: publicUrl } = supabase.storage.from("avatars").getPublicUrl(path);
    avatarUrl = publicUrl.publicUrl;

    // Limpiar fotos anteriores del usuario para no acumular archivos.
    const { data: existing } = await supabase.storage
      .from("avatars")
      .list(user.id, { limit: 50 });
    const stale = (existing ?? [])
      .map((object) => `${user.id}/${object.name}`)
      .filter((objectPath) => objectPath !== path);
    if (stale.length > 0) {
      await supabase.storage.from("avatars").remove(stale);
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone ? parsed.data.phone : null,
      city_id: parsed.data.cityId,
      ...(parsed.data.accountType
        ? { account_type: parsed.data.accountType }
        : {}),
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
    })
    .eq("id", user.id);

  if (error) return { status: "error", message: businessMessage(error) };

  revalidatePath("/inicio");
  revalidatePath("/perfil");
  revalidatePath("/equipos");
  revalidatePath("/panel");

  const redirectTo = formData.get("redirectTo");
  if (
    typeof redirectTo === "string" &&
    redirectTo.startsWith("/") &&
    !redirectTo.startsWith("//")
  ) {
    redirect(redirectTo);
  }

  return {
    status: "success",
    message: avatarUrl ? "Perfil y foto actualizados." : "Perfil actualizado.",
  };
}
