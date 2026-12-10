import type { Metadata } from "next";
import { SetupNotice } from "@/components/layout/setup-notice";
import { isSupabaseConfigured } from "@/core/config/env";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { ResetRequestForm } from "@/features/auth/components/reset-request-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function RecoverPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthScreen
      title="Recuperar contraseña"
      subtitle="Poné tu email y te enviamos un link para elegir una nueva."
    >
      {!isSupabaseConfigured ? <SetupNotice compact /> : null}

      {error === "expired" ? (
        <p className="mb-4 rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">
          El link venció o ya se usó. Pedí uno nuevo.
        </p>
      ) : null}

      <ResetRequestForm />
    </AuthScreen>
  );
}
