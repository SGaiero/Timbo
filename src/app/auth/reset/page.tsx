import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/core/config/env";
import { getSessionUser } from "@/core/auth/session";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function ResetPasswordPage() {
  const user = await getSessionUser();
  if (!user) redirect("/recuperar?error=expired");

  return (
    <AuthScreen
      title="Elegí una nueva contraseña"
      subtitle="Después vas a poder entrar con tu email y esta contraseña."
    >
      {!isSupabaseConfigured ? <SetupNotice compact /> : null}
      <UpdatePasswordForm />
    </AuthScreen>
  );
}
