import { UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { listCities } from "@/features/profile/data/queries";
import { CreateTeamDialog } from "@/features/teams/components/create-team-dialog";
import { JoinTeamForm } from "@/features/teams/components/join-team-form";
import { RespondTeamInvitationButtons } from "@/features/teams/components/respond-team-invitation-buttons";
import {
  listMyTeamInvitations,
  listMyTeams,
} from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Equipos" };

export default async function TeamsPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div>
        <PageHeader title="Equipos" />
        <EmptyState
          icon={Users}
          title="Entrá para armar tu equipo"
          description="Creá el equipo, invitá jugadores y reservá cancha a nombre del grupo."
          action={
            <Link
              href="/login?next=/equipos"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const [teams, cities, invitations] = await Promise.all([
    listMyTeams(),
    listCities(),
    listMyTeamInvitations(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tu grupo"
        title="Equipos"
        description="Un equipo, un capitán y todos los jugadores conectados."
        action={<CreateTeamDialog cities={cities} />}
      />

      {invitations.length > 0 ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <UserPlus className="size-4 text-accent" aria-hidden />
            Invitaciones para sumarte
          </h2>
          <ul className="space-y-2">
            {invitations.map((invitation) => (
              <li key={invitation.id}>
                <Card>
                  <CardContent className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/equipos/${invitation.teamId}`}
                          className="text-base font-semibold tracking-tight hover:underline"
                        >
                          {invitation.teamName}
                        </Link>
                        <FormatBadge format={invitation.teamFormat} />
                      </div>
                      <p className="text-xs text-muted">
                        {invitation.teamCityName || "Sin ciudad"}
                        {invitation.teamDescription
                          ? ` · ${invitation.teamDescription}`
                          : ""}
                      </p>
                      {invitation.message ? (
                        <p className="text-sm italic text-foreground-secondary">
                          “{invitation.message}”
                        </p>
                      ) : null}
                    </div>
                    <RespondTeamInvitationButtons invitationId={invitation.id} />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Todavía no tenés equipo"
          description="Usá el botón Crear equipo y después compartí el link de invitación con tus amigos."
        />
      ) : (
        <ul className="space-y-2">
          {teams.map((team) => (
            <li key={team.id}>
              <Link href={`/equipos/${team.id}`} className="block">
                <Card className="transition-colors hover:bg-surface-raised">
                  <CardContent className="flex flex-row items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-base font-black text-accent">
                      {team.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-base font-semibold tracking-tight">
                          {team.name}
                        </p>
                        <FormatBadge format={team.format} />
                        {team.role === "captain" ? (
                          <Badge tone="accent">Capitán</Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted">
                        {team.cityName}
                        {team.description ? ` · ${team.description}` : ""}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-accent" aria-hidden />
              Unirme con un código
            </CardTitle>
          </CardHeader>
          <CardContent>
            <JoinTeamForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
