import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { JoinTeamForm } from "@/features/teams/components/join-team-form";

export const metadata: Metadata = { title: "Sumarme a un equipo" };

export default async function JoinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/unirse/${token}`);

  return (
    <div>
      <PageHeader
        eyebrow="Invitación"
        title="Sumate al equipo"
        description="Confirmá el código y ya quedás en el plantel."
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="size-4 text-accent" aria-hidden />
            Código de invitación
          </CardTitle>
        </CardHeader>
        <CardContent>
          <JoinTeamForm initialToken={token} />
        </CardContent>
      </Card>
    </div>
  );
}
