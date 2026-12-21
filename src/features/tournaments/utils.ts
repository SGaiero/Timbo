export type TournamentType = "knockout" | "league";
export type TournamentStatus =
  | "draft"
  | "open"
  | "in_progress"
  | "completed"
  | "cancelled";
export type TournamentTeamStatus = "pending" | "approved" | "rejected";
export type TournamentMatchStatus = "scheduled" | "played" | "bye";

export const TOURNAMENT_TYPE_LABELS: Record<TournamentType, string> = {
  knockout: "Eliminación directa",
  league: "Liga",
};

export const TOURNAMENT_STATUS_LABELS: Record<TournamentStatus, string> = {
  draft: "Borrador",
  open: "Inscripción abierta",
  in_progress: "En juego",
  completed: "Finalizado",
  cancelled: "Cancelado",
};

export const TOURNAMENT_TEAM_STATUS_LABELS: Record<TournamentTeamStatus, string> =
  {
    pending: "Pendiente",
    approved: "Aprobado",
    rejected: "Rechazado",
  };

export function getRoundLabel(
  tournamentType: TournamentType,
  round: number,
  totalRounds: number,
): string {
  if (tournamentType === "league") return `Fecha ${round}`;
  const remaining = totalRounds - round;
  if (remaining === 0) return "Final";
  if (remaining === 1) return "Semifinal";
  if (remaining === 2) return "Cuartos";
  if (remaining === 3) return "Octavos";
  return `Ronda ${round}`;
}

export type StandingRow = {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
};

export function computeStandings(
  teams: Array<{ teamId: string; teamName: string }>,
  matches: Array<{
    homeTeamId: string | null;
    awayTeamId: string | null;
    homeScore: number | null;
    awayScore: number | null;
    status: TournamentMatchStatus;
  }>,
): StandingRow[] {
  const table = new Map<string, StandingRow>();
  for (const team of teams) {
    table.set(team.teamId, {
      teamId: team.teamId,
      teamName: team.teamName,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (
      match.status !== "played" ||
      !match.homeTeamId ||
      !match.awayTeamId ||
      match.homeScore === null ||
      match.awayScore === null
    ) {
      continue;
    }
    const home = table.get(match.homeTeamId);
    const away = table.get(match.awayTeamId);
    if (!home || !away) continue;

    home.played += 1;
    away.played += 1;
    home.goalsFor += match.homeScore;
    home.goalsAgainst += match.awayScore;
    away.goalsFor += match.awayScore;
    away.goalsAgainst += match.homeScore;

    if (match.homeScore > match.awayScore) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (match.awayScore > match.homeScore) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }

  const rows = Array.from(table.values());
  for (const row of rows) {
    row.goalDiff = row.goalsFor - row.goalsAgainst;
  }

  return rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamName.localeCompare(b.teamName, "es");
  });
}

export type PlannedMatch = {
  round: number;
  matchOrder: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
};

/**
 * Genera el fixture todos contra todos (round-robin) usando el método del círculo.
 * Si la cantidad de equipos es impar, agrega un libre (bye) que no se crea como partido.
 */
export function buildLeagueFixture(teamIds: string[]): PlannedMatch[] {
  if (teamIds.length < 2) return [];
  const slots: Array<string | null> = [...teamIds];
  if (slots.length % 2 === 1) {
    slots.push(null);
  }

  const n = slots.length;
  const totalRounds = n - 1;
  const matchesPerRound = n / 2;
  const result: PlannedMatch[] = [];

  for (let round = 0; round < totalRounds; round += 1) {
    let order = 0;
    for (let i = 0; i < matchesPerRound; i += 1) {
      const a = slots[i] ?? null;
      const b = slots[n - 1 - i] ?? null;
      if (!a || !b) continue;

      const swap = round % 2 === 1 && i === 0;
      result.push({
        round: round + 1,
        matchOrder: order,
        homeTeamId: swap ? b : a,
        awayTeamId: swap ? a : b,
      });
      order += 1;
    }

    // Rotar todos excepto el primero
    const fixed = slots[0] ?? null;
    const last = slots.pop() ?? null;
    slots.splice(1, 0, last);
    slots[0] = fixed;
  }

  return result;
}

export function nextPowerOfTwo(n: number): number {
  let p = 2;
  while (p < n) p *= 2;
  return p;
}

/**
 * Genera las posiciones de la llave de eliminación directa.
 * Los equipos con bye en la ronda 1 pasan directo a ronda 2 (se resuelve en actions.ts).
 */
export function buildKnockoutRounds(teamIds: string[]): {
  totalRounds: number;
  bracketSize: number;
  firstRoundPairs: Array<{ homeTeamId: string | null; awayTeamId: string | null }>;
} {
  const bracketSize = nextPowerOfTwo(Math.max(2, teamIds.length));
  const totalRounds = Math.round(Math.log2(bracketSize));

  const padded: Array<string | null> = [...teamIds];
  while (padded.length < bracketSize) {
    padded.push(null);
  }

  const firstRoundPairs: Array<{
    homeTeamId: string | null;
    awayTeamId: string | null;
  }> = [];
  for (let i = 0; i < bracketSize / 2; i += 1) {
    firstRoundPairs.push({
      homeTeamId: padded[i] ?? null,
      awayTeamId: padded[bracketSize - 1 - i] ?? null,
    });
  }

  return { totalRounds, bracketSize, firstRoundPairs };
}
