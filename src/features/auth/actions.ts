"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { homeFor } from "@/core/auth/session";
import { isSupabaseConfigured } from "@/core/config/env";
import { businessMessage } from "@/core/errors/business-errors";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "@/features/auth/types";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Ingresá un email válido");

const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña no puede superar los 72 caracteres");

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Ingresá tu contraseña"),
  next: z.string().nullish(),
});

const accountTypeSchema = z.enum(["player", "venue"]);

const resetRequestSchema = z.object({
  email: emailSchema,
});

const updatePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

const registerSchema = z
  .object({
    email: emailSchema,
    fullName: z
      .string()
      .trim()
      .min(2, "Ingresá tu nombre")
      .max(80, "Máximo 80 caracteres"),
    password: passwordSchema,
    confirmPassword: z.string(),
    next: z.string().nullish(),
    accountType: accountTypeSchema.default("player"),
    venueName: z.string().trim().max(80).optional(),
    venueAddress: z.string().trim().max(160).optional(),
    venueCityId: z.coerce.number().int().positive().optional(),
    venuePhone: z.string().trim().max(30).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })
  .superRefine((data, ctx) => {
    if (data.accountType === "venue") {
      if (!data.venueName || data.venueName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresá el nombre del complejo",
          path: ["venueName"],
        });
      }
      if (!data.venueAddress || data.venueAddress.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresá la dirección del complejo",
          path: ["venueAddress"],
        });
      }
      if (!data.venueCityId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Elegí la ciudad del complejo",
          path: ["venueCityId"],
        });
      }
      if (!data.venuePhone || data.venuePhone.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresá un teléfono de contacto para el complejo",
          path: ["venuePhone"],
        });
      }
    }
  });

function safeNext(value: unknown, fallback: string) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : fallback;
}

const notConfigured: AuthState = {
  status: "error",
  message:
    "Falta configurar Supabase. Agregá NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local y reiniciá el server.",
};

async function getOrigin() {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) return origin;
  const host = headerList.get("host");
  if (host) {
    const proto = headerList.get("x-forwarded-proto") ?? "http";
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured) return notConfigured;

  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return { status: "error", message: businessMessage(error) };

  let fallback = "/inicio";
  if (auth.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", auth.user.id)
      .maybeSingle();
    fallback = homeFor(profile?.account_type ?? null);
  }

  redirect(safeNext(parsed.data.next, fallback));
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured) return notConfigured;

  const rawCityId = formData.get("venueCityId");
  const parsed = registerSchema.safeParse({
    email: formData.get("email") ?? "",
    fullName: formData.get("fullName") ?? "",
    password: formData.get("password") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
    next: formData.get("next") ?? undefined,
    accountType: formData.get("accountType") ?? "player",
    venueName: formData.get("venueName") ?? undefined,
    venueAddress: formData.get("venueAddress") ?? undefined,
    venueCityId:
      typeof rawCityId === "string" && rawCityId.trim() ? rawCityId : undefined,
    venuePhone: formData.get("venuePhone") ?? undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const origin = await getOrigin();
  const isVenue = parsed.data.accountType === "venue";
  const defaultNext = isVenue ? "/panel" : "/onboarding";
  const next = safeNext(parsed.data.next, defaultNext);

  const userMetadata: Record<string, unknown> = {
    full_name: parsed.data.fullName,
    account_type: parsed.data.accountType,
  };
  if (isVenue) {
    userMetadata.venue_approval = "pending";
    userMetadata.requested_venue = {
      name: parsed.data.venueName!,
      address: parsed.data.venueAddress!,
      cityId: parsed.data.venueCityId!,
      phone: parsed.data.venuePhone!,
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: userMetadata,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) return { status: "error", message: businessMessage(error) };

  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return {
      status: "error",
      message: "Ese email ya tiene una cuenta. Probá iniciar sesión.",
    };
  }

  if (data.session) redirect(next);

  return {
    status: "ok",
    message: isVenue
      ? "Solicitud enviada. Apenas la aprobemos vas a poder ingresar al panel."
      : "Cuenta creada. Ya podés iniciar sesión con tu email y contraseña.",
  };
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/inicio");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured) return notConfigured;

  const parsed = resetRequestSchema.safeParse({
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const origin = await getOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/auth/reset")}`,
  });

  if (error) {
    console.error("[auth] resetPasswordForEmail:", error.message);
  }

  return {
    status: "ok",
    message:
      "Si ese email tiene una cuenta, te enviamos un link para restablecer la contraseña. Revisá también el spam.",
  };
}

export async function updatePassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!isSupabaseConfigured) return notConfigured;

  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message:
        "El link venció o no iniciaste sesión. Pedí uno nuevo desde “Olvidé mi contraseña”.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) return { status: "error", message: businessMessage(error) };

  return {
    status: "ok",
    message: "Contraseña actualizada. Ya podés usarla para entrar.",
  };
}

export async function deleteMyAccount(): Promise<{
  ok: false;
  error: string;
} | never> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Supabase no está configurado." };
  }
  if (!getServiceRoleKey()) {
    return {
      ok: false,
      error:
        "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor para completar la baja.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Iniciá sesión para eliminar tu cuenta." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return { ok: false, error: businessMessage(error) };
  }

  await supabase.auth.signOut();
  redirect("/login");
}
