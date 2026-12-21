import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { FormatBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateTournamentForm } from "@/features/tournaments/components/create-tournament-form";
import {
  TournamentStatusBadge,
  TournamentTypeBadge,
} from "@/features/tournaments/components/tournament-badges";
import { listVenueTournaments } from "@/features/tournaments/data/queries";
import { listMyVenues } from "@/features/venues/data/queries";

export const metadata: Metadata = { title: "Torneos · Mi complejo" };

export default async function PanelTorneosPage() {
  const venues = await listMyVenues();

  if (venues.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Torneos"
          description="Creá copas de eliminación directa o ligas para tu complejo."
        />
        <EmptyState
          icon={Trophy}
          title="Primero creá tu complejo"
          description="Para organizar torneos necesitás tener un complejo cargado."
        />
      </div>
    );
  }

  const tournaments = await listVenueTournaments(venues.map((v) => v.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Torneos"
        description="Armá copas de eliminación directa o ligas, aprobá equipos y cargá resultados."
      />

      <CreateTournamentForm
        venues={venues.map((v) => ({ id: v.id, name: v.name }))}
      />

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Tus torneos ({tournaments.length})
        </h2>

        {tournaments.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Todavía no creaste torneos"
            description="Usá el formulario de arriba para abrir tu primer torneo o liga."
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {tournaments.map((tournament) => (
              <li key={tournament.id}>
                <Link
                  href={`/panel/torneos/${tournament.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {tournament.name}
                      </span>
                      <TournamentStatusBadge status={tournament.status} />
                      <TournamentTypeBadge type={tournament.tournamentType} />
                      <FormatBadge format={tournament.format} />
                    </div>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span>{tournament.venueName}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="size-3" aria-hidden />
                        {tournament.approvedTeamsCount}/{tournament.maxTeams}{" "}
                        aprobados
                      </span>
                      {tournament.pendingTeamsCount > 0 ? (
                        <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">
                          {tournament.pendingTeamsCount} pendiente
                          {tournament.pendingTeamsCount === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
