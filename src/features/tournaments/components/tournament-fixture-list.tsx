import { formatDateTime } from "@/core/utils/format";
import type { TournamentMatchEntry } from "@/features/tournaments/data/queries";
import { getRoundLabel, type TournamentType } from "@/features/tournaments/utils";

export function TournamentFixtureList({
  tournamentType,
  matches,
}: {
  tournamentType: TournamentType;
  matches: TournamentMatchEntry[];
}) {
  const visible = matches.filter((m) => m.status !== "bye");
  if (visible.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-surface-sunken/40 px-4 py-6 text-center text-xs text-muted">
        Todavía no hay partidos programados.
      </p>
    );
  }

  const maxRound = Math.max(...matches.map((m) => m.round));
  const rounds = Array.from(new Set(visible.map((m) => m.round))).sort(
    (a, b) => a - b,
  );

  return (
    <div className="space-y-4">
      {rounds.map((round) => {
        const roundMatches = visible.filter((m) => m.round === round);
        return (
          <section
            key={round}
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="border-b border-line bg-surface-sunken/60 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {getRoundLabel(tournamentType, round, maxRound)}
            </div>
            <ul className="divide-y divide-line">
              {roundMatches.map((match) => (
                <li
                  key={match.id}
                  className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
                    <span className="truncate font-medium text-foreground">
                      {match.homeTeamName ?? "A definir"}
                    </span>
                    <span className="shrink-0 rounded-md bg-surface-sunken px-2 py-0.5 text-xs font-bold tabular-nums text-foreground">
                      {match.status === "played"
                        ? `${match.homeScore ?? 0} - ${match.awayScore ?? 0}`
                        : "vs"}
                    </span>
                    <span className="truncate font-medium text-foreground">
                      {match.awayTeamName ?? "A definir"}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
                    {match.scheduledAt ? (
                      <span>{formatDateTime(match.scheduledAt)}</span>
                    ) : (
                      <span>Sin horario</span>
                    )}
                    {match.courtName ? <span>· {match.courtName}</span> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
