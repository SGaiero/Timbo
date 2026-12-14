import { FileText, ShieldCheck, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Cuenta"
        title="Mi perfil"
        description="Actualizá tus datos personales, tu ciudad y la seguridad de tu cuenta."
        action={
          <Badge tone="neutral">
            {profile.accountType === "venue" ? "Cuenta Complejo" : "Cuenta Jugador"}
          </Badge>
        }
      />

      <Card className="overflow-hidden p-0 md:p-0">
        <div className="flex items-start gap-3 border-b border-line bg-surface-sunken/50 px-5 py-4 md:px-6">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
            <UserRound className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Datos personales
            </h2>
            <p className="text-xs text-muted">
              Información que usamos en tus reservas y partidos.
            </p>
          </div>
        </div>
        <CardContent className="p-5 md:p-6">
          <ProfileForm
            cities={cities}
            defaultName={profile.fullName}
            defaultPhone={profile.phone ?? ""}
            defaultCityId={profile.cityId}
            defaultAvatarUrl={profile.avatarUrl}
            defaultAccountType={profile.accountType}
            showAccountType
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0 md:p-0">
        <div className="flex items-start gap-3 border-b border-line bg-surface-sunken/50 px-5 py-4 md:px-6">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-raised text-foreground-secondary">
            <ShieldCheck className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Seguridad
            </h2>
            <p className="text-xs text-muted">
              Cambiá tu contraseña. Si entrás con Google, esta contraseña sirve para
              acceder con email.
            </p>
          </div>
        </div>
        <CardContent className="p-5 md:p-6">
          <UpdatePasswordForm />
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0 md:p-0">
        <div className="flex items-start gap-3 border-b border-line bg-surface-sunken/50 px-5 py-4 md:px-6">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-raised text-foreground-secondary">
            <FileText className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Cuenta y legales
            </h2>
            <p className="text-xs text-muted">
              Documentación legal y administración de tu cuenta.
            </p>
          </div>
        </div>
        <CardContent className="space-y-5 p-5 md:p-6">
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/terminos"
              className="inline-flex items-center rounded-md border border-line bg-surface-sunken/40 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              Términos y Condiciones
            </Link>
            <Link
              href="/privacidad"
              className="inline-flex items-center rounded-md border border-line bg-surface-sunken/40 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              Política de Privacidad
            </Link>
          </div>

          <div className="rounded-lg border border-danger/25 bg-danger-soft/30 p-4">
            <p className="text-xs font-semibold text-danger">Zona de peligro</p>
            <p className="mt-1 mb-3 text-xs leading-relaxed text-muted">
              Si dejás de usar Timbo podés eliminar tu cuenta y tus datos de forma
              permanente.
            </p>
            <DeleteAccountButton />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
