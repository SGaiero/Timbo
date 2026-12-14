import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/layout/setup-notice";
import { getCurrentProfile, homeFor } from "@/core/auth/session";
import { isSupabaseConfigured } from "@/core/config/env";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { listCities } from "@/features/profile/data/queries";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; tipo?: string }>;
}) {
  const [profile, cities, { next, tipo }] = await Promise.all([
    getCurrentProfile(),
    listCities(),
    searchParams,
  ]);

  if (profile) {
    redirect(next?.startsWith("/") ? next : homeFor(profile.accountType));
  }

  const initialAccountType = tipo === "complejo" ? "venue" : "player";

  return (
    <AuthScreen
      title="Crear cuenta"
      subtitle="Elegí si te registrás como jugador o si querés sumar tu complejo."
    >
      {!isSupabaseConfigured ? <SetupNotice compact /> : null}
      <AuthForm
        mode="register"
        cities={cities}
        initialAccountType={initialAccountType}
        {...(next ? { next } : {})}
      />
    </AuthScreen>
  );
}
