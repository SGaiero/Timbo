import { Swords, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingStatusBadge, FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { LeaveTeamButton } from "@/features/teams/components/leave-team-button";
import {
  EditTeamDrawer,
  InviteTeamDrawer,
  JerseysTeamDrawer,
} from "@/features/teams/components/team-drawers";
import { TeamFormationBoard } from "@/features/teams/components/team-formation-board";
import {
  getTeam,
  listSentTeamInvitations,
} from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Equipo" };

export default async function TeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/equipos/${id}`);

  const team = await getTeam(id);
  if (!team) notFound();

  const [bookings, sentInvitations] = await Promise.all([
    listTeamBookings(team.id),
    team.isCaptain ? listSentTeamInvitations(team.id) : Promise.resolve([]),
  ]);
  const activeMembers = team.members.filter((member) => member.status === "active");
  const isMember = activeMembers.some((member) => member.profileId === user.id);
  const activeInvites = team.invites.filter(
    (invite) =>
      !invite.revokedAt &&
      (!invite.expiresAt || new Date(invite.expiresAt).getTime() > Date.now()),
  );
  const canLeave = isMember && (!team.isCaptain || activeMembers.length <= 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl font-bold tracking-tight md:text-2xl">
              {team.name}
            </h1>
            <FormatBadge format={team.format} />
            {team.isCaptain ? <Badge tone="accent">Capitán</Badge> : null}
          </div>
          <p className="text-xs text-muted">
            {team.cityName} · {activeMembers.length} jugador
            {activeMembers.length === 1 ? "" : "es"}
          </p>
          {team.description ? (
            <p className="max-w-prose pt-1 text-sm text-foreground-secondary">
              {team.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/buscar-partido"
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-surface-raised/60 px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
          >
            <Swords className="size-3.5 text-accent" aria-hidden />
            Buscar rival
          </Link>
          {team.isCaptain ? (
            <EditTeamDrawer
              teamId={team.id}
              defaultName={team.name}
              defaultDescription={team.description ?? ""}
            />
          ) : null}
        </div>
      </div>

      <TeamFormationBoard
        teamId={team.id}
        format={team.format}
        preset={team.formationPreset}
        isCaptain={team.isCaptain}
        members={activeMembers.map((member) => ({
          profileId: member.profileId,
          fullName: member.fullName,
          avatarUrl: member.avatarUrl,
          jerseyNumber: member.jerseyNumber,
          formationSlot: member.formationSlot,
        }))}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Plantel ({activeMembers.length})
            </h2>
            {team.isCaptain ? (
              <div className="flex items-center gap-2">
                <JerseysTeamDrawer
                  teamId={team.id}
                  members={activeMembers.map((member) => ({
                    profileId: member.profileId,
                    fullName: member.fullName,
                    jerseyNumber: member.jerseyNumber,
                    role: member.role,
                  }))}
                />
                <InviteTeamDrawer
                  teamId={team.id}
                  sentInvitations={sentInvitations.map((inv) => ({
                    id: inv.id,
                    fullName: inv.fullName,
                    avatarUrl: inv.avatarUrl,
                  }))}
                  activeInvites={activeInvites.map((inv) => ({
                    id: inv.id,
                    token: inv.token,
                    maxUses: inv.maxUses,
                    expiresAt: inv.expiresAt,
                  }))}
                />
              </div>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            <ul className="divide-y divide-line">
              {team.members.map((member) => (
                <li
                  key={member.profileId}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                      {member.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.avatarUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        member.fullName.charAt(0).toUpperCase()
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {member.fullName}
                        {member.profileId === user.id ? (
                          <span className="ml-1 text-xs text-muted">(vos)</span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted">
                        {member.role === "captain" ? "Capitán" : "Jugador"}
                        {member.jerseyNumber ? ` · #${member.jerseyNumber}` : ""}
                        {member.status === "left" ? " · Salió" : ""}
                      </p>
                    </div>
                  </div>
                  {member.role === "captain" ? (
                    <Trophy className="size-4 text-accent" aria-label="Capitán" />
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Próximos turnos
            </h2>
            {bookings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line bg-surface/50 px-4 py-6 text-center text-xs text-muted">
                No hay reservas vigentes.{" "}
                <Link
                  href="/canchas"
                  className="font-medium text-accent hover:underline"
                >
                  Reservar cancha
                </Link>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-line bg-surface">
                <ul className="divide-y divide-line">
                  {bookings.slice(0, 4).map((booking) => (
                    <li
                      key={booking.id}
                      className="flex items-start justify-between gap-2 px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {booking.venueName} · {booking.courtName}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {formatDateTime(booking.startsAt)} ·{" "}
                          {formatARS(booking.priceTotal)}
                        </p>
                      </div>
                      <BookingStatusBadge status={booking.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {canLeave ? (
            <div className="pt-2">
              <LeaveTeamButton teamId={team.id} teamName={team.name} />
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
