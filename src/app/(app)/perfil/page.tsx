import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div>
      <PageHeader
        title="Mi perfil"
        description="Actualizá tus datos de contacto y tu ciudad."
      />
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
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

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">
            Cambiá tu contraseña. Si entrás con Google, esta contraseña sirve para
            acceder con email.
          </p>
          <UpdatePasswordForm />
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Cuenta y legales</CardTitle>
        </CardHeader>
        <CardContent className="gap-4">
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/terminos" className="font-medium text-accent hover:underline">
              Términos y Condiciones
            </Link>
            <Link href="/privacidad" className="font-medium text-accent hover:underline">
              Política de Privacidad
            </Link>
          </div>
          <div className="border-t border-line pt-4">
            <p className="mb-3 text-xs text-muted">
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
