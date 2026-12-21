import type { StandingRow } from "@/features/tournaments/utils";

export function TournamentStandings({ rows }: { rows: StandingRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-surface-sunken/40 px-4 py-6 text-center text-xs text-muted">
        Todavía no hay equipos aprobados para armar la tabla.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[460px] text-left text-xs">
        <thead>
          <tr className="border-b border-line bg-surface-sunken/60 text-[10px] font-semibold uppercase tracking-wider text-muted">
            <th className="w-8 px-3 py-2.5 text-center">#</th>
            <th className="px-3 py-2.5">Equipo</th>
            <th className="px-2 py-2.5 text-center">PJ</th>
            <th className="px-2 py-2.5 text-center">G</th>
            <th className="px-2 py-2.5 text-center">E</th>
            <th className="px-2 py-2.5 text-center">P</th>
            <th className="px-2 py-2.5 text-center">GF</th>
            <th className="px-2 py-2.5 text-center">GC</th>
            <th className="px-2 py-2.5 text-center">DG</th>
            <th className="px-3 py-2.5 text-center text-foreground">PTS</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, idx) => (
            <tr
              key={row.teamId}
              className="transition-colors hover:bg-surface-raised/50"
            >
              <td className="px-3 py-2.5 text-center font-semibold tabular-nums text-muted">
                {idx + 1}
              </td>
              <td className="px-3 py-2.5 font-medium text-foreground">
                {row.teamName}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.played}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.won}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.drawn}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.lost}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.goalsFor}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.goalsAgainst}
              </td>
              <td className="px-2 py-2.5 text-center tabular-nums text-muted">
                {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
              </td>
              <td className="px-3 py-2.5 text-center text-sm font-bold tabular-nums text-accent">
                {row.points}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
