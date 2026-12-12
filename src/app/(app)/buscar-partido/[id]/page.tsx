import {
  CalendarDays,
  MapPin,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import {
  ChallengeStatusBadge,
  FormatBadge,
} from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { isoToArgentinaInput } from "@/core/utils/datetime";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { ApplyToChallengeForm } from "@/features/matchmaking/components/apply-to-challenge-form";
import { AttachBookingForm } from "@/features/matchmaking/components/attach-booking-form";
import { CancelChallengeButton } from "@/features/matchmaking/components/cancel-challenge-button";
import { CancelChallengeInvitationButton } from "@/features/matchmaking/components/cancel-challenge-invitation-button";
import { InviteTeamForm } from "@/features/matchmaking/components/invite-team-form";
import { RespondApplicationForm } from "@/features/matchmaking/components/respond-application-form";
import {
  getChallenge,
  listChallengeInvitations,
} from "@/features/matchmaking/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Partido" };

export default async function ChallengePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/buscar-partido/${id}`);

  const challenge = await getChallenge(id);
  if (!challenge) notFound();

  const teams = await listMyTeams();
  const homeTeam = teams.find((team) => team.id === challenge.teamId);
  const isHomeCaptain = homeTeam?.role === "captain";
  const isMember = Boolean(homeTeam);
  const isOpen = challenge.status === "open" || challenge.status === "negotiating";
  const appliedTeamIds = new Set(challenge.applications.map((app) => app.teamId));
  const myApplication = challenge.applications.find((app) =>
    teams.some((team) => team.id === app.teamId),
  );
  const eligibleTeams = teams.filter(
    (team) =>
      team.role === "captain" &&
      team.format === challenge.teamFormat &&
      team.id !== challenge.teamId &&
      !appliedTeamIds.has(team.id),
  );

  const [bookings, challengeInvitations] = await Promise.all([
    isHomeCaptain ? listTeamBookings(challenge.teamId) : Promise.resolve([]),
    isHomeCaptain
      ? listChallengeInvitations(challenge.id)
      : Promise.resolve([]),
  ]);
  const eligibleBookings = bookings.filter(
    (booking) =>
      booking.courtFormat === challenge.teamFormat &&
      new Date(booking.startsAt).getTime() > Date.now(),
  );

  const challengeDate = isoToArgentinaInput(challenge.windowStart).slice(0, 10);
  const courtSearchHref = `/canchas?city=${challenge.cityId}&date=${challengeDate}`;
  const isPrivate = challenge.visibility === "private";
  const acceptedInvitationTeamIds = new Set(
    challengeInvitations
      .filter((invitation) => invitation.status === "accepted")
      .map((invitation) => invitation.teamId),
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/buscar-partido"
          className="mb-3 inline-block text-sm text-muted hover:text-foreground"
        >
          ← Buscar partido
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
            {challenge.teamName}
          </h1>
          <FormatBadge format={challenge.teamFormat} />
          <ChallengeStatusBadge status={challenge.status} />
          {isPrivate ? <Badge tone="neutral">Privado</Badge> : null}
          {isMember ? <Badge tone="accent">Tu equipo</Badge> : null}
        </div>
        <p className="mt-1 text-sm text-muted">
          Busca rival para {formatDate(challenge.windowStart)} ·{" "}
          {formatTime(challenge.windowStart)} a {formatTime(challenge.windowEnd)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {isHomeCaptain && isOpen ? (
            <Card id="invitar" className="scroll-mt-20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Swords className="size-4 text-accent" aria-hidden />
                  Invitar rival
                </CardTitle>
              </CardHeader>
              <CardContent className="gap-4">
                <p className="text-sm text-muted">
                  Buscá al rival y enviale la invitación. No hace falta pasarle un link.
                </p>
                <InviteTeamForm challengeId={challenge.id} />

                {challengeInvitations.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      Invitaciones enviadas
                    </p>
                    <ul className="divide-y divide-line rounded-sm border border-line">
                      {challengeInvitations.map((invitation) => (
                        <li
                          key={invitation.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/equipos/${invitation.teamId}`}
                                className="truncate text-sm font-medium hover:underline"
                              >
                                {invitation.teamName}
                              </Link>
                              <FormatBadge format={invitation.teamFormat} />
                            </div>
                            <p className="text-xs text-muted">
                              {invitation.teamCityName || "Sin ciudad"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              tone={
                                invitation.status === "accepted"
                                  ? "success"
                                  : invitation.status === "declined"
                                    ? "danger"
                                    : invitation.status === "cancelled"
                                      ? "neutral"
                                      : "warning"
                              }
                            >
                              {invitation.status === "accepted"
                                ? "Aceptada"
                                : invitation.status === "declined"
                                  ? "Rechazada"
                                  : invitation.status === "cancelled"
                                    ? "Cancelada"
                                    : "Pendiente"}
                            </Badge>
                            {invitation.status === "pending" ? (
                              <CancelChallengeInvitationButton
                                invitationId={invitation.id}
                                teamName={invitation.teamName}
                              />
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {isMember || challenge.applications.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-4 text-accent" aria-hidden />
                  {isMember
                    ? `Postulaciones (${challenge.applications.length})`
                    : "Tu postulación"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {challenge.applications.length === 0 ? (
                  <p className="text-sm text-muted">
                    {challengeInvitations.length > 0
                      ? "Todavía no respondieron los equipos invitados."
                      : "Todavía no hay equipos postulados."}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {challenge.applications.map((application) => (
                      <li
                        key={application.id}
                        className="space-y-3 rounded-sm border border-line bg-surface-sunken px-3 py-3"
                      >
                        <div className="flex items-start gap-3">
                          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-surface text-sm font-bold">
                            {application.teamLogoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={application.teamLogoUrl}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              application.teamName.charAt(0).toUpperCase()
                            )}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold">
                                {application.teamName}
                              </p>
                              <FormatBadge format={application.teamFormat} />
                              <Badge
                                tone={
                                  application.status === "accepted"
                                    ? "success"
                                    : application.status === "rejected"
                                      ? "danger"
                                      : acceptedInvitationTeamIds.has(
                                            application.teamId,
                                          )
                                        ? "info"
                                        : "warning"
                                }
                              >
                                {application.status === "accepted"
                                  ? "Aceptada"
                                  : application.status === "rejected"
                                    ? "Rechazada"
                                    : acceptedInvitationTeamIds.has(
                                          application.teamId,
                                        )
                                      ? "Invitación aceptada"
                                      : "Pendiente"}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted">
                              {application.teamCityName || "Sin ciudad"} ·{" "}
                              {application.memberCount} jugador
                              {application.memberCount === 1 ? "" : "es"}
                              {application.captainName
                                ? ` · Capitán: ${application.captainName}`
                                : ""}
                            </p>
                            {application.played > 0 ? (
                              <p className="text-xs text-muted">
                                {application.played} partido
                                {application.played === 1 ? "" : "s"} ·{" "}
                                {application.wins} ganado
                                {application.wins === 1 ? "" : "s"}
                              </p>
                            ) : null}
                            {application.teamDescription ? (
                              <p className="text-sm text-foreground-secondary">
                                {application.teamDescription}
                              </p>
                            ) : null}
                            {application.message ? (
                              <p className="text-xs italic text-muted">
                                “{application.message}”
                              </p>
                            ) : null}
                            <Link
                              href={`/equipos/${application.teamId}`}
                              className="inline-block text-xs font-medium text-accent hover:underline"
                            >
                              Ver equipo
                            </Link>
                          </div>
                        </div>

                        {isHomeCaptain &&
                        application.status === "pending" &&
                        isOpen ? (
                          challenge.booking ? (
                            <RespondApplicationForm
                              applicationId={application.id}
                              challengeId={challenge.id}
                            />
                          ) : (
                            <p className="text-xs text-muted">
                              Falta la cancha para cerrar.{" "}
                              <Link
                                href="#cancha"
                                className="font-medium text-accent hover:underline"
                              >
                                Elegir cancha
                              </Link>
                            </p>
                          )
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : null}

          {!isMember && isOpen ? (
            <Card>
              <CardHeader>
                <CardTitle>Postular mi equipo</CardTitle>
              </CardHeader>
              <CardContent>
                {myApplication ? (
                  <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
                    Ya enviaste una postulación con {myApplication.teamName}.
                    Estado: {myApplication.status}.
                  </p>
                ) : (
                  <ApplyToChallengeForm
                    challengeId={challenge.id}
                    teams={eligibleTeams.map((team) => ({
                      id: team.id,
                      name: team.name,
                      format: team.format,
                    }))}
                  />
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside className="order-first space-y-4 lg:order-last">
          <div className="space-y-4 lg:sticky lg:top-20">
            <Card>
              <CardContent className="gap-3">
                <div className="flex items-start gap-3">
                  <CalendarDays
                    className="mt-0.5 size-5 shrink-0 text-accent"
                    aria-hidden
                  />
                  <div>
                    <p className="text-sm font-semibold tabular-nums">
                      {formatDate(challenge.windowStart)}
                    </p>
                    <p className="text-2xl font-bold tracking-tight tabular-nums">
                      {formatTime(challenge.windowStart)}–
                      {formatTime(challenge.windowEnd)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <div>
                    <p className="text-sm font-medium">{challenge.cityName}</p>
                    <p className="text-xs text-muted">
                      {challenge.splitCost
                        ? "Gastos compartidos"
                        : "Costo a cargo del local"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <div>
                    <p className="text-sm font-medium">{challenge.teamName}</p>
                    <p className="text-xs text-muted">
                      Equipo local · {challenge.teamFormat.toUpperCase()}
                    </p>
                  </div>
                </div>

                <div className="border-t border-line pt-3">
                  <CopyLinkButton
                    path={`/buscar-partido/${challenge.id}`}
                    label={isPrivate ? "Copiar link privado" : "Compartir partido"}
                  />
                </div>
              </CardContent>
            </Card>

            <Card id="cancha" className="scroll-mt-20">
              <CardHeader className="flex-row items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="size-4 text-accent" aria-hidden />
                  Cancha
                </CardTitle>
                {challenge.booking ? (
                  <Badge tone="success">Reservada</Badge>
                ) : isHomeCaptain && isOpen ? (
                  <Badge tone="warning">Falta elegir</Badge>
                ) : null}
              </CardHeader>
              <CardContent className="gap-3">
                {challenge.booking ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">
                      {challenge.booking.venueName} · {challenge.booking.courtName}
                    </p>
                    <p className="text-muted tabular-nums">
                      {formatDate(challenge.booking.startsAt)} ·{" "}
                      {formatTime(challenge.booking.startsAt)} a{" "}
                      {formatTime(challenge.booking.endsAt)} ·{" "}
                      {formatARS(challenge.booking.priceTotal)}
                    </p>
                    {challenge.booking.venueSlug ? (
                      <Link
                        href={`/canchas/${challenge.booking.venueSlug}`}
                        className="inline-block text-sm font-medium text-accent hover:underline"
                      >
                        Ver complejo
                      </Link>
                    ) : null}
                  </div>
                ) : isHomeCaptain && isOpen ? (
                  eligibleBookings.length > 0 ? (
                    <div className="flex flex-col gap-3">
                      <p className="text-sm text-muted">
                        Elegí la reserva que va con el partido.
                      </p>
                      <AttachBookingForm
                        challengeId={challenge.id}
                        bookings={eligibleBookings.map((booking) => ({
                          id: booking.id,
                          startsAt: booking.startsAt,
                          venueName: booking.venueName,
                          courtName: booking.courtName,
                        }))}
                      />
                      <Link
                        href={courtSearchHref}
                        className="w-fit text-sm font-medium text-accent hover:underline"
                      >
                        Reservar otra cancha
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <p className="text-sm text-muted">
                        {bookings.length > 0
                          ? "Tus reservas no son de este formato."
                          : "Reservá una cancha para el partido."}
                      </p>
                      <Link
                        href={courtSearchHref}
                        className="inline-flex h-10 w-fit items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                      >
                        <CalendarDays className="size-4" aria-hidden />
                        Reservar cancha
                      </Link>
                    </div>
                  )
                ) : (
                  <p className="text-sm text-muted">
                    {challenge.hasBooking
                      ? "Cancha reservada. El detalle se muestra al confirmarse el partido."
                      : "El local todavía no eligió la cancha."}
                  </p>
                )}
              </CardContent>
            </Card>

            {isHomeCaptain && isOpen ? (
              <CancelChallengeButton challengeId={challenge.id} />
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
