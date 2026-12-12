import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/core/config/env";
import { getCurrentProfile, homeFor } from "@/core/auth/session";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthScreen } from "@/features/auth/components/auth-screen";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const profile = await getCurrentProfile();
  const { next } = await searchParams;
  if (profile) {
    redirect(next?.startsWith("/") ? next : homeFor(profile.accountType));
  }

  return (
    <AuthScreen
      title="Entrá al equipo"
      subtitle="Creá tu cuenta con tu email o con Google."
    >
      {!isSupabaseConfigured ? <SetupNotice compact /> : null}
      <AuthForm mode="register" {...(next ? { next } : {})} />
    </AuthScreen>
  );
}
