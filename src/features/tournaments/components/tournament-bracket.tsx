import { cn } from "@/core/utils/cn";
import { formatDateTime } from "@/core/utils/format";
import type { TournamentMatchEntry } from "@/features/tournaments/data/queries";
import { getRoundLabel } from "@/features/tournaments/utils";

export function TournamentBracket({
  matches,
}: {
  matches: TournamentMatchEntry[];
}) {
  if (matches.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-surface-sunken/40 px-4 py-6 text-center text-xs text-muted">
        La llave todavía no fue generada.
      </p>
    );
  }

  const maxRound = Math.max(...matches.map((m) => m.round));
  const rounds = Array.from({ length: maxRound }, (_, i) => i + 1);

  return (
    <div className="overflow-x-auto pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex min-w-max items-stretch gap-3 sm:gap-4">
        {rounds.map((round) => {
          const roundMatches = matches
            .filter((m) => m.round === round)
            .sort((a, b) => a.matchOrder - b.matchOrder);
          const label = getRoundLabel("knockout", round, maxRound);

          return (
            <div
              key={round}
              className="flex w-[220px] shrink-0 snap-start flex-col gap-3 sm:w-56"
            >
              <p className="rounded-md bg-surface-sunken px-2.5 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-muted">
                {label}
              </p>

              <div className="flex flex-1 flex-col justify-around gap-3">
                {roundMatches.map((match) => {
                  const homeWon =
                    match.homeTeamId !== null &&
                    match.winnerTeamId === match.homeTeamId;
                  const awayWon =
                    match.awayTeamId !== null &&
                    match.winnerTeamId === match.awayTeamId;
                  const isBye = match.status === "bye";

                  return (
                    <div
                      key={match.id}
                      className={cn(
                        "overflow-hidden rounded-xl border bg-surface",
                        match.status === "played"
                          ? "border-line-strong"
                          : "border-line",
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-between gap-2 border-b border-line px-3 py-2 text-xs",
                          homeWon && "bg-accent-soft/50 font-semibold text-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "truncate",
                            !match.homeTeamName && "italic text-muted",
                          )}
                        >
                          {match.homeTeamName ?? (isBye ? "Libre" : "A definir")}
                        </span>
                        <span className="tabular-nums font-semibold">
                          {match.homeScore ?? "-"}
                        </span>
                      </div>
                      <div
                        className={cn(
                          "flex items-center justify-between gap-2 px-3 py-2 text-xs",
                          awayWon && "bg-accent-soft/50 font-semibold text-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "truncate",
                            !match.awayTeamName && "italic text-muted",
                          )}
                        >
                          {match.awayTeamName ?? (isBye ? "Libre" : "A definir")}
                        </span>
                        <span className="tabular-nums font-semibold">
                          {match.awayScore ?? "-"}
                        </span>
                      </div>
                      {match.scheduledAt || match.courtName ? (
                        <div className="border-t border-line bg-surface-sunken/50 px-3 py-1 text-[10px] text-muted">
                          {match.scheduledAt
                            ? formatDateTime(match.scheduledAt)
                            : ""}
                          {match.scheduledAt && match.courtName ? " · " : ""}
                          {match.courtName ?? ""}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
