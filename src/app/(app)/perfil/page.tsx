import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile } from "@/core/auth/session";
import { DeleteAccountButton } from "@/features/auth/components/delete-account-button";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { listCities } from "@/features/profile/data/queries";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/perfil");

  const cities = await listCities();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader
        title="Mi perfil"
        action={
          <Badge tone="neutral">
            {profile.accountType === "venue" ? "Complejo" : "Jugador"}
          </Badge>
        }
      />

      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <ProfileForm
          cities={cities}
          defaultName={profile.fullName}
          defaultPhone={profile.phone ?? ""}
          defaultCityId={profile.cityId}
          defaultAvatarUrl={profile.avatarUrl}
        />
      </section>

      <details className="group overflow-hidden rounded-xl border border-line bg-surface">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised/50 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5">
            <Lock className="size-4 text-muted" aria-hidden />
            Cambiar contraseña
          </span>
          <ChevronDown
            className="size-4 text-muted transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="border-t border-line px-4 py-4 sm:px-5">
          <UpdatePasswordForm />
        </div>
      </details>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="divide-y divide-line">
          <Link
            href="/terminos"
            className="flex items-center justify-between px-4 py-3 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-raised/50 hover:text-foreground"
          >
            <span>Términos y Condiciones</span>
            <ChevronRight className="size-3.5 text-muted" aria-hidden />
          </Link>
          <Link
            href="/privacidad"
            className="flex items-center justify-between px-4 py-3 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-raised/50 hover:text-foreground"
          >
            <span>Política de Privacidad</span>
            <ChevronRight className="size-3.5 text-muted" aria-hidden />
          </Link>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs font-medium text-muted">Cuenta</span>
            <DeleteAccountButton />
          </div>
        </div>
      </section>
    </div>
  );
}
