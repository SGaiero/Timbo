import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/core/config/env";
import { getCurrentProfile, homeFor } from "@/core/auth/session";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthScreen } from "@/features/auth/components/auth-screen";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const profile = await getCurrentProfile();
  const { next, error } = await searchParams;
  if (profile) {
    redirect(next?.startsWith("/") ? next : homeFor(profile.accountType));
  }

  return (
    <AuthScreen
      title="Volvé a la cancha"
      subtitle="Entrá con tu email y contraseña."
    >
      {!isSupabaseConfigured ? <SetupNotice compact /> : null}

      {error === "google" ? (
        <p className="mb-4 rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">
          El acceso con Google todavía no está configurado. Probá con email y
          contraseña.
        </p>
      ) : null}

      {error === "auth" ? (
        <p className="mb-4 rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">
          El enlace no es válido o venció. Intentá de nuevo.
        </p>
      ) : null}

      <AuthForm mode="login" {...(next ? { next } : {})} />
    </AuthScreen>
  );
}
