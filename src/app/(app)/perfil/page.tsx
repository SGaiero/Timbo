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
    <div className="max-w-2xl space-y-8">
      <PageHeader
        title="Mi perfil"
        description="Actualizá tus datos personales, tu ciudad y la seguridad de tu cuenta."
        action={
          <Badge tone="neutral">
            {profile.accountType === "venue" ? "Cuenta Complejo" : "Cuenta Jugador"}
          </Badge>
        }
      />

      <section className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Datos personales
          </h2>
          <p className="text-xs text-muted">
            Información visible en tus reservas, equipos y partidos.
          </p>
        </div>
        <ProfileForm
          cities={cities}
          defaultName={profile.fullName}
          defaultPhone={profile.phone ?? ""}
          defaultCityId={profile.cityId}
          defaultAvatarUrl={profile.avatarUrl}
        />
      </section>

      <section className="space-y-4 border-t border-line pt-7">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Seguridad</h2>
          <p className="text-xs text-muted">
            Cambiá tu contraseña. Si entrás con Google, también te sirve para
            acceder con email.
          </p>
        </div>
        <UpdatePasswordForm />
      </section>

      <section className="space-y-5 border-t border-line pt-7">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Cuenta y legales
          </h2>
          <p className="text-xs text-muted">
            Documentación legal y baja permanente de tu cuenta.
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <Link
            href="/terminos"
            className="font-medium text-foreground underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
          >
            Términos y Condiciones
          </Link>
          <Link
            href="/privacidad"
            className="font-medium text-foreground underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
          >
            Política de Privacidad
          </Link>
        </div>

        <div className="rounded-lg border border-danger/25 bg-danger-soft/40 p-4">
          <p className="text-xs font-semibold text-danger">Eliminar cuenta</p>
          <p className="mt-1 mb-3 text-xs leading-relaxed text-muted">
            Si dejás de usar Timbo podés eliminar tu cuenta y tus datos de forma
            permanente.
          </p>
          <DeleteAccountButton />
        </div>
      </section>
    </div>
  );
}
