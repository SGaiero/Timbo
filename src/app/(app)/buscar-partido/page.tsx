import { CalendarDays, MapPin, Plus, Swords, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChallengeStatusBadge, FormatBadge, MatchStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import { formatDate, formatTime } from "@/core/utils/format";
import { CreateChallengeForm } from "@/features/matchmaking/components/create-challenge-form";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  listMyChallengeInvitations,
  listMyChallenges,
  listMyMatches,
  listOpenChallenges,
} from "@/features/matchmaking/data/queries";
import { listCities } from "@/features/profile/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Buscar partido" };

export default async function MatchmakingPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div>
        <PageHeader title="Buscar partido" />
        <EmptyState
          icon={Swords}
          title="Entrá para buscar rival"
          description="Publicá tu desafío o postulate al de otro equipo de tu zona."
          action={
            <Link
              href="/login?next=/buscar-partido"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
            >
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const teams = await listMyTeams();
  const captainTeams = teams.filter((team) => team.role === "captain");
  const [cities, openChallenges, myChallenges, matches, challengeInvitations] =
    await Promise.all([
      listCities(),
      listOpenChallenges(),
      listMyChallenges(teams.map((team) => team.id)),
      listMyMatches(),
      listMyChallengeInvitations(captainTeams.map((team) => team.id)),
    ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Matchmaking"
        title="Buscar partido"
        description="Publicá tu franja y dejá que el rival aparezca."
      />

      <section id="publicar">
        {captainTeams.length > 0 ? (
          <details className="group rounded-lg border border-line bg-surface shadow-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
              <div>
                <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <Plus className="size-4 text-accent" aria-hidden />
                  Publicar un desafío
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Elegí equipo, ciudad y franja horaria.
                </p>
              </div>
              <span className="text-sm font-medium text-accent group-open:hidden">
                Abrir
              </span>
              <span className="hidden text-sm font-medium text-muted group-open:inline">
                Cerrar
              </span>
            </summary>
            <div className="border-t border-line p-4">
              <CreateChallengeForm
                teams={captainTeams.map((team) => ({
                  id: team.id,
                  name: team.name,
                  format: team.format,
                }))}
                cities={cities}
              />
            </div>
          </details>
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-surface px-4 py-5 text-sm text-muted">
            Para publicar un desafío tenés que ser capitán de un equipo.{" "}
            <Link href="/equipos" className="font-medium text-accent hover:underline">
              Crear equipo
            </Link>
          </div>
        )}
      </section>

      {challengeInvitations.length > 0 ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <Swords className="size-4 text-accent" aria-hidden />
            Invitaciones para jugar
          </h2>
          <ul className="space-y-2">
            {challengeInvitations.map((invitation) => (
              <li key={invitation.id}>
                <Card>
                  <CardContent className="gap-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/buscar-partido/${invitation.challengeId}`}
                            className="text-sm font-semibold hover:underline"
                          >
                            {invitation.homeTeamName}
                          </Link>
                          <FormatBadge format={invitation.homeTeamFormat} />
                          {invitation.visibility === "private" ? (
                            <Badge tone="neutral">Privado</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">
                          {formatDate(invitation.windowStart)} ·{" "}
                          {formatTime(invitation.windowStart)} a{" "}
                          {formatTime(invitation.windowEnd)} · {invitation.cityName}
                        </p>
                        {invitation.message ? (
                          <p className="text-sm italic text-foreground-secondary">
                            “{invitation.message}”
                          </p>
                        ) : null}
                        <Link
                          href={`/buscar-partido/${invitation.challengeId}`}
                          className="inline-block text-xs font-medium text-accent hover:underline"
                        >
                          Ver desafío
                        </Link>
                      </div>
                      <RespondChallengeInvitationButtons
                        invitationId={invitation.id}
                      />
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {myChallenges.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold tracking-tight">Mis desafíos</h2>
          <ul className="space-y-2">
            {myChallenges.map((challenge) => (
              <li key={challenge.id}>
                <Card>
                  <CardContent className="gap-2">
                    <Link
                      href={`/buscar-partido/${challenge.id}`}
                      className="flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{challenge.teamName}</p>
                          <FormatBadge format={challenge.teamFormat} />
                          {challenge.visibility === "private" ? (
                            <Badge tone="neutral">Privado</Badge>
                          ) : null}
                        </div>
                        <ChallengeStatusBadge status={challenge.status} />
                      </div>
                      <p className="text-xs text-muted">
                        {formatDate(challenge.windowStart)} ·{" "}
                        {formatTime(challenge.windowStart)} a{" "}
                        {formatTime(challenge.windowEnd)} · {challenge.cityName}
                      </p>
                    </Link>

                    {challenge.visibility === "private" &&
                    (challenge.status === "open" ||
                      challenge.status === "negotiating") ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                        <p className="text-xs text-muted">
                          Solo lo ven los equipos que invites.
                        </p>
                        <Link
                          href={`/buscar-partido/${challenge.id}#invitar`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                        >
                          <Swords className="size-3.5" aria-hidden />
                          Invitar rival
                        </Link>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">Desafíos públicos</h2>
        {openChallenges.length === 0 ? (
          <EmptyState
            icon={Swords}
            title="No hay desafíos públicos"
            description="Publicá el tuyo o creá uno privado e invitá al rival desde la app."
          />
        ) : (
          <ul className="space-y-2">
            {openChallenges.map((challenge) => {
              const mine = teams.some((team) => team.id === challenge.teamId);
              return (
                <li key={challenge.id}>
                  <Link href={`/buscar-partido/${challenge.id}`} className="block">
                    <Card className="transition-colors hover:bg-surface-raised">
                      <CardContent className="gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-semibold tracking-tight">
                              {challenge.teamName}
                            </p>
                            <FormatBadge format={challenge.teamFormat} />
                            {mine ? <Badge tone="accent">Tu desafío</Badge> : null}
                          </div>
                          <ChallengeStatusBadge status={challenge.status} />
                        </div>
                        <p className="flex items-center gap-1.5 text-sm text-muted">
                          <CalendarDays className="size-3.5 shrink-0" aria-hidden />
                          {formatDate(challenge.windowStart)} ·{" "}
                          {formatTime(challenge.windowStart)} a{" "}
                          {formatTime(challenge.windowEnd)}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-muted">
                          <MapPin className="size-3.5 shrink-0" aria-hidden />
                          {challenge.cityName}
                          {challenge.splitCost ? " · Costo dividido" : ""}
                          {challenge.bookingId ? " · Cancha reservada" : ""}
                        </p>
                        {challenge.notes ? (
                          <p className="line-clamp-2 text-xs text-foreground-secondary">
                            {challenge.notes}
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {matches.length > 0 ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <Trophy className="size-4 text-accent" aria-hidden />
            Mis partidos
          </h2>
          <ul className="space-y-2">
            {matches.map((match) => (
              <li key={match.id}>
                <Card>
                  <CardContent className="flex flex-row items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold">
                        {match.homeTeamName} vs {match.awayTeamName}
                      </p>
                      <p className="text-xs text-muted">
                        {match.startsAt ? formatDate(match.startsAt) : "Sin fecha"}
                        {match.courtName ? ` · ${match.venueName} · ${match.courtName}` : ""}
                      </p>
                      {match.homeScore !== null ? (
                        <p className="text-xs font-medium text-foreground-secondary">
                          Resultado: {match.homeScore}–{match.awayScore}
                        </p>
                      ) : null}
                    </div>
                    <MatchStatusBadge status={match.status} />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
