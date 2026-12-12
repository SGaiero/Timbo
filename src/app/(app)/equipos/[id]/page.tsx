import { CalendarDays, Link2, Swords, Trophy, UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import { FormatBadge, BookingStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDateTime } from "@/core/utils/format";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { CancelTeamInvitationButton } from "@/features/teams/components/cancel-team-invitation-button";
import { CreateInviteForm } from "@/features/teams/components/create-invite-form";
import { EditTeamForm } from "@/features/teams/components/edit-team-form";
import { InvitePlayerForm } from "@/features/teams/components/invite-player-form";
import { LeaveTeamButton } from "@/features/teams/components/leave-team-button";
import { JerseyNumbersForm } from "@/features/teams/components/jersey-numbers-form";
import { RevokeInviteButton } from "@/features/teams/components/revoke-invite-button";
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
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              {team.name}
            </h1>
            <FormatBadge format={team.format} />
            {team.isCaptain ? <Badge tone="accent">Capitán</Badge> : null}
          </div>
          <p className="text-sm text-muted">
            {team.cityName} · {activeMembers.length} jugador
            {activeMembers.length === 1 ? "" : "es"}
          </p>
          {team.description ? (
            <p className="max-w-prose text-sm text-foreground-secondary">
              {team.description}
            </p>
          ) : null}
        </div>
        <Link
          href="/buscar-partido"
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-semibold transition-colors hover:bg-surface"
        >
          <Swords className="size-4" aria-hidden />
          Buscar rival
        </Link>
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

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4 text-accent" aria-hidden />
                Plantel
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-line">
                {team.members.map((member) => (
                  <li
                    key={member.profileId}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2">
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
                        <p className="text-sm font-medium">
                          {member.fullName}
                          {member.profileId === user.id ? " (vos)" : ""}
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
            </CardContent>
          </Card>

          {team.isCaptain ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="size-4 text-accent" aria-hidden />
                  Invitar jugadores
                </CardTitle>
              </CardHeader>
              <CardContent className="gap-5">
                <InvitePlayerForm teamId={team.id} />

                {sentInvitations.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Invitaciones enviadas
                    </p>
                    <ul className="divide-y divide-line rounded-sm border border-line">
                      {sentInvitations.map((invitation) => (
                        <li
                          key={invitation.id}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                              {invitation.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={invitation.avatarUrl}
                                  alt=""
                                  className="size-full object-cover"
                                />
                              ) : (
                                invitation.fullName.charAt(0).toUpperCase()
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {invitation.fullName}
                              </p>
                              <p className="text-xs text-muted">
                                Esperando respuesta
                              </p>
                            </div>
                          </div>
                          <CancelTeamInvitationButton
                            invitationId={invitation.id}
                            teamId={team.id}
                            playerName={invitation.fullName}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="border-t border-line pt-4">
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Link2 className="size-4 text-accent" aria-hidden />
                    O compartí un link
                  </p>
                  <CreateInviteForm teamId={team.id} />

                  {activeInvites.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {activeInvites.map((invite) => (
                        <li
                          key={invite.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-surface-sunken px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs text-foreground-secondary">
                              /unirse/{invite.token}
                            </p>
                            <p className="text-[11px] text-muted">
                              {invite.maxUses
                                ? `Hasta ${invite.maxUses} usos`
                                : "Sin límite de usos"}
                              {invite.expiresAt
                                ? ` · vence ${new Date(invite.expiresAt).toLocaleDateString("es-AR")}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <CopyLinkButton path={`/unirse/${invite.token}`} />
                            <RevokeInviteButton inviteId={invite.id} teamId={team.id} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-xs text-muted">
                      Generá un link y compartilo por WhatsApp. Quien lo abra se suma solo.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {team.isCaptain ? (
            <Card>
              <CardHeader>
                <CardTitle>Dorsales</CardTitle>
              </CardHeader>
              <CardContent>
                <JerseyNumbersForm
                  teamId={team.id}
                  members={activeMembers.map((member) => ({
                    profileId: member.profileId,
                    fullName: member.fullName,
                    jerseyNumber: member.jerseyNumber,
                    role: member.role,
                  }))}
                />
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="space-y-4 lg:sticky lg:top-20">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-accent" aria-hidden />
                  Próximos turnos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <p className="text-sm text-muted">
                    No hay reservas vigentes.{" "}
                    <Link href="/canchas" className="font-medium text-accent hover:underline">
                      Reservar cancha
                    </Link>
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {bookings.slice(0, 3).map((booking) => (
                      <li
                        key={booking.id}
                        className="flex items-start justify-between gap-2 rounded-sm bg-surface-sunken px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {booking.venueName} · {booking.courtName}
                          </p>
                          <p className="text-xs text-muted">
                            {formatDateTime(booking.startsAt)} · {formatARS(booking.priceTotal)}
                          </p>
                        </div>
                        <BookingStatusBadge status={booking.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {team.isCaptain ? (
              <Card>
                <CardHeader>
                  <CardTitle>Editar equipo</CardTitle>
                </CardHeader>
                <CardContent>
                  <EditTeamForm
                    teamId={team.id}
                    defaultName={team.name}
                    defaultDescription={team.description ?? ""}
                  />
                </CardContent>
              </Card>
            ) : null}

            {canLeave ? (
              <LeaveTeamButton teamId={team.id} teamName={team.name} />
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
