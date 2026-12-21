import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, MapPin, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { FormatBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatARS } from "@/core/utils/format";
import {
  TournamentStatusBadge,
  TournamentTypeBadge,
} from "@/features/tournaments/components/tournament-badges";
import { listPublicTournaments } from "@/features/tournaments/data/queries";

export const metadata: Metadata = { title: "Torneos" };

export default async function TorneosPage() {
  const tournaments = await listPublicTournaments();

  const open = tournaments.filter((t) => t.status === "open");
  const active = tournaments.filter((t) => t.status === "in_progress");
  const past = tournaments.filter(
    (t) => t.status === "completed" || t.status === "cancelled",
  );

  function renderGroup(title: string, items: typeof tournaments) {
    if (items.length === 0) return null;
    return (
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
          {title} ({items.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((tournament) => (
            <Link
              key={tournament.id}
              href={`/torneos/${tournament.id}`}
              className="group flex flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-raised/40"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <TournamentStatusBadge status={tournament.status} />
                  <TournamentTypeBadge type={tournament.tournamentType} />
                  <FormatBadge format={tournament.format} />
                </div>

                <div>
                  <h3 className="text-base font-semibold tracking-tight text-foreground group-hover:text-accent">
                    {tournament.name}
                  </h3>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="size-3.5 text-accent" aria-hidden />
                    {tournament.venueName}
                    {tournament.cityName ? ` · ${tournament.cityName}` : ""}
                  </p>
                </div>

                {tournament.prizeDescription ? (
                  <p className="line-clamp-1 text-xs text-foreground-secondary">
                    Premio: {tournament.prizeDescription}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="size-3.5" aria-hidden />
                  {tournament.approvedTeamsCount} / {tournament.maxTeams} equipos
                </span>
                <span className="font-medium text-foreground">
                  {tournament.entryFee > 0
                    ? formatARS(tournament.entryFee)
                    : "Gratis"}
                </span>
                {tournament.startsOn ? (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="size-3.5" aria-hidden />
                    {tournament.startsOn}
                  </span>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Torneos"
        description="Inscribí a tu equipo en copas y ligas locales."
      />

      {tournaments.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="Todavía no hay torneos publicados"
          description="Cuando los complejos abran copas o ligas, las vas a ver acá para inscribir a tu equipo."
        />
      ) : (
        <div className="space-y-7">
          {renderGroup("Inscripción abierta", open)}
          {renderGroup("En juego", active)}
          {renderGroup("Finalizados", past)}
        </div>
      )}
    </div>
  );
}
