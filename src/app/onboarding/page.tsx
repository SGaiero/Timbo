import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { listCities } from "@/features/profile/data/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Completá tu perfil" };

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/onboarding");

  const [cities, supabase] = await Promise.all([listCities(), createClient()]);
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name,phone,city_id,avatar_url,account_type")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.account_type === "venue") {
    redirect("/panel");
  }

  return (
    <main className="mx-auto w-full max-w-md px-5 py-10">
      <PageHeader
        title="Completá tu perfil"
        description="Cargá tu ciudad y tus datos para empezar a reservar canchas y buscar rivales."
      />

      <div className="rounded-lg border border-line bg-surface p-5">
        <ProfileForm
          cities={cities}
          defaultName={profile?.full_name ?? user.email?.split("@")[0] ?? ""}
          defaultPhone={profile?.phone ?? ""}
          defaultCityId={profile?.city_id ?? null}
          defaultAvatarUrl={profile?.avatar_url ?? null}
          afterSaveRedirect="/inicio"
        />
      </div>

      <p className="mt-5 text-center text-xs text-muted">
        <Link href="/inicio" className="font-medium text-accent hover:underline">
          Ir al inicio
        </Link>
      </p>
    </main>
  );
}
