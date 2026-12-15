import { ChevronRight, UserCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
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
          title="Entrá para ver tus equipos"
          action={
            <Link
              href="/login?next=/equipos"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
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
        title="Equipos"
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/amigos"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              <UserCheck className="size-3.5 text-accent" aria-hidden />
              Amigos
            </Link>
            <CreateTeamDialog cities={cities} />
          </div>
        }
      />

      {invitations.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-accent">
            Invitaciones pendientes ({invitations.length})
          </div>
          <ul className="divide-y divide-line">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/equipos/${invitation.teamId}`}
                      className="text-[13px] font-medium text-foreground hover:text-accent"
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
                    {invitation.message ? ` · “${invitation.message}”` : ""}
                  </p>
                </div>
                <RespondTeamInvitationButtons invitationId={invitation.id} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          Mis equipos ({teams.length})
        </div>
        {teams.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="Todavía no tenés equipo"
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/equipos/${team.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-foreground">
                        {team.name}
                      </span>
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
                  <ChevronRight className="size-3.5 shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          Unirme con un código
        </div>
        <div className="max-w-md p-3.5">
          <JoinTeamForm />
        </div>
      </section>
    </div>
  );
}
