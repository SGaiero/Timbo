import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, Trophy, Users } from "lucide-react";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import { FormatBadge } from "@/components/domain/status-badge";
import { getSessionUser } from "@/core/auth/session";
import { formatARS } from "@/core/utils/format";
import { listMyTeams } from "@/features/teams/data/queries";
import {
  TournamentStatusBadge,
  TournamentTypeBadge,
} from "@/features/tournaments/components/tournament-badges";
import { TournamentBracket } from "@/features/tournaments/components/tournament-bracket";
import { TournamentFixtureList } from "@/features/tournaments/components/tournament-fixture-list";
import { TournamentRegisterButton } from "@/features/tournaments/components/tournament-register-button";
import { TournamentStandings } from "@/features/tournaments/components/tournament-standings";
import { getTournamentDetail } from "@/features/tournaments/data/queries";
import { computeStandings } from "@/features/tournaments/utils";

export const metadata: Metadata = { title: "Torneo" };

export default async function TorneoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [tournament, user] = await Promise.all([
    getTournamentDetail(id),
    getSessionUser(),
  ]);

  if (!tournament || tournament.status === "draft") notFound();

  const myTeams = user ? await listMyTeams() : [];
  const captainTeams = myTeams.filter((t) => t.role === "captain");
  const myTeamIds = new Set(myTeams.map((t) => t.id));

  const myEntries = tournament.teams
    .filter((entry) => myTeamIds.has(entry.teamId))
    .map((entry) => ({
      teamId: entry.teamId,
      teamName: entry.teamName,
      status: entry.status,
    }));

  const approvedTeams = tournament.teams.filter((t) => t.status === "approved");
  const standings =
    tournament.tournamentType === "league"
      ? computeStandings(
          approvedTeams.map((t) => ({ teamId: t.teamId, teamName: t.teamName })),
          tournament.matches,
        )
      : [];

  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/torneos/${tournament.id}`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/torneos"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Torneos
        </Link>

        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <TournamentStatusBadge status={tournament.status} />
              <TournamentTypeBadge type={tournament.tournamentType} />
              <FormatBadge format={tournament.format} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tournament.name}
            </h1>

            {tournament.description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-muted">
                {tournament.description}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted">
              <Link
                href={`/canchas/${tournament.venueSlug}`}
                className="inline-flex items-center gap-1 font-medium text-foreground hover:text-accent"
              >
                <MapPin className="size-3.5 text-accent" aria-hidden />
                {tournament.venueName}
                {tournament.cityName ? ` · ${tournament.cityName}` : ""}
              </Link>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="size-3.5 text-accent" aria-hidden />
                {approvedTeams.length} / {tournament.maxTeams} equipos
              </span>
              {tournament.startsOn ? (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="size-3.5 text-accent" aria-hidden />
                  Inicio: {tournament.startsOn}
                  {tournament.endsOn ? ` · Cierre: ${tournament.endsOn}` : ""}
                </span>
              ) : null}
              <span className="font-medium text-foreground">
                Inscripción:{" "}
                {tournament.entryFee > 0
                  ? formatARS(tournament.entryFee)
                  : "Gratis"}
              </span>
            </div>

            {tournament.prizeDescription ? (
              <p className="inline-flex items-center gap-1.5 rounded-lg bg-accent-soft/60 px-2.5 py-1 text-xs font-medium text-accent">
                <Trophy className="size-3.5" aria-hidden />
                Premio: {tournament.prizeDescription}
              </p>
            ) : null}
          </div>

          <CopyLinkButton
            path={`/torneos/${tournament.id}`}
            label="Compartir"
            title={tournament.name}
            text={`Mirá el torneo ${tournament.name} en ${tournament.venueName} en Timbo`}
          />
        </div>
      </div>

      <TournamentRegisterButton
        tournamentId={tournament.id}
        isOpen={tournament.status === "open"}
        isLoggedIn={Boolean(user)}
        myTeams={captainTeams.map((t) => ({
          id: t.id,
          name: t.name,
          format: t.format,
        }))}
        myEntries={myEntries}
      />

      {tournament.tournamentType === "league" ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Tabla de posiciones
          </h2>
          <TournamentStandings rows={standings} />
        </section>
      ) : (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Llave de eliminación
          </h2>
          <TournamentBracket matches={tournament.matches} />
        </section>
      )}

      {tournament.matches.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Fixture y resultados
          </h2>
          <TournamentFixtureList
            tournamentType={tournament.tournamentType}
            matches={tournament.matches}
          />
        </section>
      ) : null}

      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Equipos confirmados ({approvedTeams.length})
        </h2>
        {approvedTeams.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-surface-sunken/40 px-4 py-6 text-center text-xs text-muted">
            Todavía no hay equipos confirmados.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {approvedTeams.map((team) => (
              <li
                key={team.id}
                className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-foreground"
              >
                <span className="size-2 rounded-full bg-accent" aria-hidden />
                <span className="truncate">{team.teamName}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
