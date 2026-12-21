import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import { FormatBadge } from "@/components/domain/status-badge";
import { TournamentAdminPanel } from "@/features/tournaments/components/tournament-admin-panel";
import {
  TournamentStatusBadge,
  TournamentTypeBadge,
} from "@/features/tournaments/components/tournament-badges";
import { TournamentBracket } from "@/features/tournaments/components/tournament-bracket";
import { TournamentStandings } from "@/features/tournaments/components/tournament-standings";
import { getTournamentDetail } from "@/features/tournaments/data/queries";
import { computeStandings } from "@/features/tournaments/utils";
import { listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Administrar torneo · Mi complejo" };

export default async function PanelTorneoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [venues, tournament] = await Promise.all([
    listMyVenues(),
    getTournamentDetail(id),
  ]);

  if (!tournament) notFound();
  const canManage = venues.some((v) => v.id === tournament.venueId);
  if (!canManage) notFound();

  const approvedTeams = tournament.teams.filter((t) => t.status === "approved");
  const standings =
    tournament.tournamentType === "league"
      ? computeStandings(
          approvedTeams.map((t) => ({ teamId: t.teamId, teamName: t.teamName })),
          tournament.matches,
        )
      : [];

  const publicUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/torneos/${tournament.id}`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/panel/torneos"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Torneos
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <TournamentStatusBadge status={tournament.status} />
              <TournamentTypeBadge type={tournament.tournamentType} />
              <FormatBadge format={tournament.format} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {tournament.name}
            </h1>
            <p className="text-xs text-muted">{tournament.venueName}</p>
          </div>

          <div className="flex items-center gap-2">
            <CopyLinkButton
              path={`/torneos/${tournament.id}`}
              label="Compartir link"
              title={tournament.name}
              text={`Inscribí tu equipo al torneo ${tournament.name} en ${tournament.venueName}`}
            />
            {tournament.status !== "draft" ? (
              <Link
                href={`/torneos/${tournament.id}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-sunken px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong"
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Ver público
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <TournamentAdminPanel tournament={tournament} />

      {tournament.tournamentType === "league" && approvedTeams.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Vista previa · Tabla de posiciones
          </h2>
          <TournamentStandings rows={standings} />
        </section>
      ) : null}

      {tournament.tournamentType === "knockout" &&
      tournament.matches.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Vista previa · Llave
          </h2>
          <TournamentBracket matches={tournament.matches} />
        </section>
      ) : null}
    </div>
  );
}
