import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/core/config/env";
import { getSessionUser } from "@/core/auth/session";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthScreen } from "@/features/auth/components/auth-screen";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getSessionUser();
  const { next } = await searchParams;
  if (user) redirect(next?.startsWith("/") ? next : "/inicio");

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
