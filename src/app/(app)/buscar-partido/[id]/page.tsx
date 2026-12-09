import { CalendarDays, MapPin, Trophy, Users } from "lucide-react";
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
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { ApplyToChallengeForm } from "@/features/matchmaking/components/apply-to-challenge-form";
import { AttachBookingForm } from "@/features/matchmaking/components/attach-booking-form";
import { CancelChallengeButton } from "@/features/matchmaking/components/cancel-challenge-button";
import { RespondApplicationForm } from "@/features/matchmaking/components/respond-application-form";
import { getChallenge } from "@/features/matchmaking/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Desafío" };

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
  const bookings = isHomeCaptain ? await listTeamBookings(challenge.teamId) : [];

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
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {challenge.teamName}
          </h1>
          <FormatBadge format={challenge.teamFormat} />
          <ChallengeStatusBadge status={challenge.status} />
          {isMember ? <Badge tone="accent">Tu equipo</Badge> : null}
        </div>
        <p className="mt-1 text-sm text-muted">
          Busca rival para {formatDate(challenge.windowStart)} ·{" "}
          {formatTime(challenge.windowStart)} a {formatTime(challenge.windowEnd)}
        </p>
      </div>

      <Card>
        <CardContent className="gap-2">
          <p className="flex items-center gap-1.5 text-sm text-foreground-secondary">
            <CalendarDays className="size-4 text-accent" aria-hidden />
            {formatDate(challenge.windowStart)} · {formatTime(challenge.windowStart)} a{" "}
            {formatTime(challenge.windowEnd)}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-foreground-secondary">
            <MapPin className="size-4 text-accent" aria-hidden />
            {challenge.cityName}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-foreground-secondary">
            <Users className="size-4 text-accent" aria-hidden />
            {challenge.splitCost ? "Costo de cancha dividido" : "Costo a cargo del local"}
          </p>
          {challenge.notes ? (
            <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
              {challenge.notes}
            </p>
          ) : null}
          <div className="pt-1">
            <CopyLinkButton path={`/buscar-partido/${challenge.id}`} label="Compartir desafío" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cancha reservada</CardTitle>
        </CardHeader>
        <CardContent>
          {challenge.booking ? (
            <div className="space-y-1 text-sm">
              <p className="font-medium">
                {challenge.booking.venueName} · {challenge.booking.courtName}
              </p>
              <p className="text-muted">
                {formatDate(challenge.booking.startsAt)} ·{" "}
                {formatTime(challenge.booking.startsAt)} a{" "}
                {formatTime(challenge.booking.endsAt)} ·{" "}
                {formatARS(challenge.booking.priceTotal)}
              </p>
            </div>
          ) : isHomeCaptain && isOpen ? (
            <AttachBookingForm
              challengeId={challenge.id}
              bookings={bookings.map((booking) => ({
                id: booking.id,
                startsAt: booking.startsAt,
                venueName: booking.venueName,
                courtName: booking.courtName,
              }))}
            />
          ) : (
            <p className="text-sm text-muted">
              Todavía no hay cancha reservada. Cuando el equipo local la vincule, se
              muestra acá.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-4 text-accent" aria-hidden />
            Postulaciones ({challenge.applications.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {challenge.applications.length === 0 ? (
            <p className="text-sm text-muted">
              Todavía no hay equipos postulados.
            </p>
          ) : (
            <ul className="space-y-3">
              {challenge.applications.map((application) => (
                <li
                  key={application.id}
                  className="space-y-2 rounded-sm border border-line bg-surface-sunken px-3 py-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        {application.teamName}
                        <FormatBadge format={application.teamFormat} />
                      </p>
                      {application.message ? (
                        <p className="text-xs text-muted">{application.message}</p>
                      ) : null}
                    </div>
                    <Badge
                      tone={
                        application.status === "accepted"
                          ? "success"
                          : application.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {application.status === "accepted"
                        ? "Aceptada"
                        : application.status === "rejected"
                          ? "Rechazada"
                          : "Pendiente"}
                    </Badge>
                  </div>

                  {isHomeCaptain && application.status === "pending" && isOpen ? (
                    <RespondApplicationForm
                      applicationId={application.id}
                      challengeId={challenge.id}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {!isMember && isOpen ? (
        <Card>
          <CardHeader>
            <CardTitle>Postular mi equipo</CardTitle>
          </CardHeader>
          <CardContent>
            {myApplication ? (
              <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
                Ya enviaste una postulación con {myApplication.teamName}. Estado:{" "}
                {myApplication.status}.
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

      {isHomeCaptain && isOpen ? (
        <CancelChallengeButton challengeId={challenge.id} />
      ) : null}
    </div>
  );
}
