import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile } from "@/core/auth/session";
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
    </div>
  );
}
