import { Swords, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingStatusBadge, FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { listMyFriends } from "@/features/friends/data/queries";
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

  const [bookings, sentInvitations, myFriends] = await Promise.all([
    listTeamBookings(team.id),
    team.isCaptain ? listSentTeamInvitations(team.id) : Promise.resolve([]),
    team.isCaptain ? listMyFriends() : Promise.resolve([]),
  ]);
  const activeMembers = team.members.filter((member) => member.status === "active");
  const activeMemberIds = new Set(activeMembers.map((member) => member.profileId));
  const pendingInvitationIds = new Set(
    sentInvitations.map((invitation) => invitation.profileId),
  );
  const invitableFriends = myFriends
    .filter((friend) => !activeMemberIds.has(friend.profileId))
    .map((friend) => ({
      profileId: friend.profileId,
      fullName: friend.fullName,
      avatarUrl: friend.avatarUrl,
      cityName: friend.cityName,
      hasPendingInvitation: pendingInvitationIds.has(friend.profileId),
    }));
  const isMember = activeMembers.some((member) => member.profileId === user.id);
  const activeInvites = team.invites.filter(
    (invite) =>
      !invite.revokedAt &&
      (!invite.expiresAt || new Date(invite.expiresAt).getTime() > Date.now()),
  );
  const canLeave = isMember && (!team.isCaptain || activeMembers.length <= 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">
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
            <p className="max-w-prose pt-1 text-xs text-foreground-secondary">
              {team.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/buscar-partido"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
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
        <section className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Plantel ({activeMembers.length})
            </span>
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
                  friends={invitableFriends}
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

          <ul className="divide-y divide-line">
            {team.members.map((member) => (
              <li
                key={member.profileId}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
              >
                <div className="flex items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-[11px] font-bold">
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
                    <p className="text-[13px] font-medium text-foreground">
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
                  <Trophy className="size-3.5 text-accent" aria-label="Capitán" />
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-4">
          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Próximos turnos
              </span>
            </div>
            {bookings.length === 0 ? (
              <div className="px-3.5 py-6 text-center text-xs text-muted">
                No hay reservas vigentes.{" "}
                <Link
                  href="/canchas"
                  className="font-medium text-accent hover:underline"
                >
                  Reservar cancha
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {bookings.slice(0, 4).map((booking) => (
                  <li
                    key={booking.id}
                    className="flex items-start justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {booking.venueName} · {booking.courtName}
                      </p>
                      <p className="text-xs tabular-nums text-muted">
                        {formatDateTime(booking.startsAt)} ·{" "}
                        {formatARS(booking.priceTotal)}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {canLeave ? (
            <div className="pt-1">
              <LeaveTeamButton teamId={team.id} teamName={team.name} />
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
