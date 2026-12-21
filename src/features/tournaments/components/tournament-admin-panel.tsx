"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  CalendarClock,
  Check,
  ChevronRight,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/core/utils/cn";
import { formatDateTime } from "@/core/utils/format";
import {
  deleteTournament,
  generateTournamentFixture,
  recordTournamentMatchResult,
  respondTournamentTeam,
  scheduleTournamentMatch,
  updateTournamentStatus,
} from "@/features/tournaments/actions";
import { TournamentTeamStatusBadge } from "@/features/tournaments/components/tournament-badges";
import type {
  TournamentDetail,
  TournamentMatchEntry,
} from "@/features/tournaments/data/queries";
import {
  getRoundLabel,
  type TournamentStatus,
} from "@/features/tournaments/utils";

function MatchAdminRow({
  tournament,
  match,
  onFeedback,
}: {
  tournament: TournamentDetail;
  match: TournamentMatchEntry;
  onFeedback: (status: "success" | "error", message: string) => void;
}) {
  const [homeScore, setHomeScore] = useState(
    match.homeScore !== null ? String(match.homeScore) : "",
  );
  const [awayScore, setAwayScore] = useState(
    match.awayScore !== null ? String(match.awayScore) : "",
  );
  const [winnerId, setWinnerId] = useState(match.winnerTeamId ?? "");
  const [courtId, setCourtId] = useState(match.courtId ?? "");
  const [scheduledAt, setScheduledAt] = useState(
    match.scheduledAt ? match.scheduledAt.slice(0, 16) : "",
  );
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  if (match.status === "bye") return null;

  const canScore = Boolean(match.homeTeamId && match.awayTeamId);
  const isDraw =
    homeScore !== "" &&
    awayScore !== "" &&
    Number(homeScore) === Number(awayScore);

  const scoreChanged =
    homeScore !== (match.homeScore !== null ? String(match.homeScore) : "") ||
    awayScore !== (match.awayScore !== null ? String(match.awayScore) : "") ||
    (isDraw && winnerId !== (match.winnerTeamId ?? ""));

  function saveResult() {
    if (homeScore === "" || awayScore === "") {
      onFeedback("error", "Ingresá ambos puntajes para guardar.");
      return;
    }
    startTransition(async () => {
      const result = await recordTournamentMatchResult({
        tournamentId: tournament.id,
        matchId: match.id,
        homeScore: Number(homeScore),
        awayScore: Number(awayScore),
        winnerTeamId:
          tournament.tournamentType === "knockout" && isDraw
            ? winnerId || null
            : null,
      });
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      onFeedback("success", "Resultado guardado.");
    });
  }

  function saveSchedule() {
    startTransition(async () => {
      const result = await scheduleTournamentMatch({
        tournamentId: tournament.id,
        matchId: match.id,
        courtId: courtId || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      });
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      setScheduleOpen(false);
      onFeedback("success", "Horario actualizado.");
    });
  }

  const homeWon =
    match.status === "played" &&
    match.homeTeamId !== null &&
    match.winnerTeamId === match.homeTeamId;
  const awayWon =
    match.status === "played" &&
    match.awayTeamId !== null &&
    match.winnerTeamId === match.awayTeamId;

  return (
    <li className="px-4 py-3.5 sm:py-2.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        {/* Cruce y resultado en una línea */}
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 sm:gap-3">
          <span
            className={cn(
              "truncate text-right text-[13px] leading-tight",
              !match.homeTeamName
                ? "italic text-muted"
                : homeWon
                  ? "font-semibold text-foreground"
                  : "font-medium text-foreground-secondary",
            )}
          >
            {match.homeTeamName ?? "A definir"}
          </span>

          {canScore ? (
            <div className="flex items-center gap-1.5 sm:gap-1">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={homeScore}
                disabled={pending}
                onChange={(e) => setHomeScore(e.target.value)}
                aria-label={`Goles de ${match.homeTeamName}`}
                className="h-10 w-12 rounded-lg border border-line bg-surface-sunken text-center text-base font-semibold tabular-nums text-foreground transition-colors [appearance:textfield] focus:border-accent focus:outline-none sm:h-7 sm:w-10 sm:rounded-md sm:text-xs [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span className="text-xs text-muted">–</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={awayScore}
                disabled={pending}
                onChange={(e) => setAwayScore(e.target.value)}
                aria-label={`Goles de ${match.awayTeamName}`}
                className="h-10 w-12 rounded-lg border border-line bg-surface-sunken text-center text-base font-semibold tabular-nums text-foreground transition-colors [appearance:textfield] focus:border-accent focus:outline-none sm:h-7 sm:w-10 sm:rounded-md sm:text-xs [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          ) : (
            <span className="rounded-md bg-surface-sunken px-2 py-0.5 text-[11px] text-muted">
              vs
            </span>
          )}

          <span
            className={cn(
              "truncate text-left text-[13px] leading-tight",
              !match.awayTeamName
                ? "italic text-muted"
                : awayWon
                  ? "font-semibold text-foreground"
                  : "font-medium text-foreground-secondary",
            )}
          >
            {match.awayTeamName ?? "A definir"}
          </span>
        </div>

        {/* Acciones compactas (ancho fijo en desktop, cómodas en móvil) */}
        <div className="flex shrink-0 items-center gap-2 sm:justify-end sm:gap-1.5">
          <button
            type="button"
            onClick={() => setScheduleOpen((v) => !v)}
            aria-expanded={scheduleOpen}
            aria-label="Programar horario y cancha"
            title="Horario y cancha"
            className={cn(
              "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors sm:size-7 sm:rounded-md sm:px-0",
              scheduleOpen || match.scheduledAt || match.courtName
                ? "border-accent/40 bg-accent-soft text-accent"
                : "border-line bg-surface text-muted hover:border-line-strong hover:text-foreground",
            )}
          >
            <CalendarClock className="size-4 sm:size-3.5" aria-hidden />
            <span className="sm:hidden">Horario</span>
          </button>

          {canScore ? (
            <Button
              type="button"
              variant={scoreChanged || match.status !== "played" ? "primary" : "secondary"}
              disabled={pending}
              onClick={saveResult}
              className="h-10 flex-1 gap-1.5 rounded-lg px-3 text-xs font-medium sm:h-7 sm:w-[76px] sm:flex-none sm:gap-1 sm:rounded-md sm:px-2 sm:text-[11px]"
            >
              <Check className="size-3.5 sm:size-3" aria-hidden />
              {match.status === "played" && !scoreChanged ? "Jugado" : "Guardar"}
            </Button>
          ) : (
            <span className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-surface-sunken/70 text-xs font-medium text-muted sm:h-7 sm:w-[76px] sm:flex-none sm:rounded-md sm:text-[10px]">
              Pendiente
            </span>
          )}
        </div>
      </div>

      {/* Horario y cancha debajo del cruce sin correr el marcador */}
      {(match.scheduledAt || match.courtName) && !scheduleOpen ? (
        <div className="mt-2 flex justify-center sm:mt-1 sm:pr-[112px]">
          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="text-[11px] text-muted transition-colors hover:text-foreground"
            title="Editar horario y cancha"
          >
            {match.scheduledAt ? formatDateTime(match.scheduledAt) : ""}
            {match.scheduledAt && match.courtName ? " · " : ""}
            {match.courtName ?? ""}
          </button>
        </div>
      ) : null}

      {/* Desempate por penales solo cuando hay empate en knockout */}
      {tournament.tournamentType === "knockout" && isDraw && canScore ? (
        <div className="mt-3 space-y-1.5 rounded-xl bg-surface-sunken/60 p-3 text-xs sm:mt-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-2 sm:space-y-0 sm:rounded-lg sm:py-1.5">
          <span className="block font-medium text-muted sm:inline">
            Penales · avanza:
          </span>
          <Select
            value={winnerId}
            onChange={(e) => setWinnerId(e.target.value)}
            className="h-10 w-full text-base sm:h-7 sm:w-auto sm:min-w-36 sm:text-xs"
          >
            <option value="">Elegir equipo...</option>
            <option value={match.homeTeamId ?? ""}>{match.homeTeamName}</option>
            <option value={match.awayTeamId ?? ""}>{match.awayTeamName}</option>
          </Select>
        </div>
      ) : null}

      {/* Panel plegable de horario y cancha (con labels visibles para iOS/Android) */}
      {scheduleOpen ? (
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-surface-sunken/50 p-3.5 sm:mt-2 sm:flex sm:flex-wrap sm:items-end sm:gap-2.5 sm:space-y-0 sm:rounded-lg sm:p-2.5">
          <div className="space-y-1 sm:flex-1 sm:min-w-48">
            <label className="block text-[11px] font-medium text-muted">
              Fecha y hora
            </label>
            <div className="relative">
              <Input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="h-10 min-h-10 w-full bg-surface text-base sm:h-8 sm:min-h-8 sm:text-xs"
              />
              {!scheduledAt ? (
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted/80 sm:hidden">
                  Elegí fecha y hora...
                </span>
              ) : null}
            </div>
          </div>

          {tournament.venueCourts.length > 0 ? (
            <div className="space-y-1 sm:min-w-36">
              <label className="block text-[11px] font-medium text-muted">
                Cancha
              </label>
              <Select
                value={courtId}
                onChange={(e) => setCourtId(e.target.value)}
                className="h-10 w-full bg-surface text-base sm:h-8 sm:text-xs"
              >
                <option value="">Sin cancha</option>
                {tournament.venueCourts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={saveSchedule}
            className="h-10 w-full px-3 text-xs sm:h-8 sm:w-auto sm:px-3 sm:text-[11px]"
          >
            Guardar horario
          </Button>
        </div>
      ) : null}
    </li>
  );
}

export function TournamentAdminPanel({
  tournament,
}: {
  tournament: TournamentDetail;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    status: "idle" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  const visibleMatches = useMemo(
    () => tournament.matches.filter((m) => m.status !== "bye"),
    [tournament.matches],
  );
  const maxRound =
    tournament.matches.length > 0
      ? Math.max(...tournament.matches.map((m) => m.round))
      : 1;
  const rounds = useMemo(
    () =>
      Array.from(new Set(visibleMatches.map((m) => m.round))).sort(
        (a, b) => a - b,
      ),
    [visibleMatches],
  );

  const defaultRound = useMemo(() => {
    const firstPending = rounds.find((r) =>
      visibleMatches.some((m) => m.round === r && m.status !== "played"),
    );
    return firstPending ?? rounds[0] ?? 1;
  }, [rounds, visibleMatches]);

  const [selectedRound, setSelectedRound] = useState<number>(defaultRound);
  const activeRound = rounds.includes(selectedRound)
    ? selectedRound
    : defaultRound;
  const roundMatches = visibleMatches.filter((m) => m.round === activeRound);

  const approvedCount = tournament.teams.filter(
    (t) => t.status === "approved",
  ).length;
  const pendingTeamsCount = tournament.teams.filter(
    (t) => t.status === "pending",
  ).length;

  function onFeedback(status: "success" | "error", message: string) {
    setFeedback({ status, message });
  }

  function handleStatusChange(next: TournamentStatus) {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await updateTournamentStatus(tournament.id, next);
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      onFeedback("success", "Estado del torneo actualizado.");
    });
  }

  function handleTeamDecision(entryId: string, approve: boolean) {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await respondTournamentTeam(tournament.id, entryId, approve);
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      onFeedback(
        "success",
        approve ? "Equipo aprobado." : "Equipo rechazado.",
      );
    });
  }

  function handleGenerate() {
    if (
      tournament.matches.length > 0 &&
      !window.confirm(
        "¿Regenerar el fixture? Se borrarán los partidos y resultados cargados.",
      )
    ) {
      return;
    }
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await generateTournamentFixture(tournament.id);
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      onFeedback(
        "success",
        tournament.tournamentType === "knockout"
          ? "Llave generada. El torneo pasó a En juego."
          : "Fixture de liga generado. El torneo pasó a En juego.",
      );
    });
  }

  function handleDelete() {
    if (!window.confirm(`¿Eliminar el torneo "${tournament.name}"?`)) return;
    startTransition(async () => {
      const result = await deleteTournament(tournament.id);
      if (!result.ok) {
        onFeedback("error", result.error);
        return;
      }
      router.push("/panel/torneos");
    });
  }

  return (
    <div className="space-y-4">
      <FormAlert status={feedback.status} message={feedback.message} />

      {/* Barra de controles compacta */}
      <section className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={tournament.status}
            disabled={pending}
            onChange={(e) =>
              handleStatusChange(e.target.value as TournamentStatus)
            }
            className="h-8 w-auto min-w-40 text-xs"
          >
            <option value="draft">Borrador</option>
            <option value="open">Inscripción abierta</option>
            <option value="in_progress">En juego</option>
            <option value="completed">Finalizado</option>
            <option value="cancelled">Cancelado</option>
          </Select>

          <Button
            type="button"
            disabled={pending || approvedCount < 2}
            onClick={handleGenerate}
            className="h-8 gap-1.5 px-3 text-xs"
          >
            <Sparkles className="size-3.5" aria-hidden />
            {tournament.matches.length > 0
              ? "Regenerar"
              : tournament.tournamentType === "knockout"
                ? "Generar llave"
                : "Generar fixture"}
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={handleDelete}
          className="h-8 gap-1 px-2.5 text-xs text-danger hover:bg-danger-soft"
        >
          <Trash2 className="size-3.5" aria-hidden />
          Eliminar
        </Button>
      </section>

      {/* Equipos (colapsable cuando ya hay fixture generado) */}
      <details
        open={visibleMatches.length === 0 || pendingTeamsCount > 0}
        className="group overflow-hidden rounded-xl border border-line bg-surface"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between bg-surface-sunken/50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-foreground">
          <span className="flex items-center gap-2">
            Equipos ({approvedCount} / {tournament.maxTeams})
            {pendingTeamsCount > 0 ? (
              <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-warning">
                {pendingTeamsCount} pendiente{pendingTeamsCount === 1 ? "" : "s"}
              </span>
            ) : null}
          </span>
          <ChevronRight
            className="size-3.5 transition-transform group-open:rotate-90"
            aria-hidden
          />
        </summary>

        <div className="border-t border-line">
          {tournament.teams.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted">
              Todavía no se inscribió ningún equipo. Compartí el link público del
              torneo para sumar inscriptos.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {tournament.teams.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground sm:text-sm">
                      {entry.teamName}
                    </span>
                    <TournamentTeamStatusBadge status={entry.status} />
                  </div>

                  <div className="flex items-center gap-1">
                    {entry.status !== "approved" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={pending}
                        onClick={() => handleTeamDecision(entry.id, true)}
                        className="h-7 gap-1 px-2 text-[11px]"
                      >
                        <Check className="size-3 text-accent" aria-hidden />
                        Aprobar
                      </Button>
                    ) : null}
                    {entry.status !== "rejected" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => handleTeamDecision(entry.id, false)}
                        className="h-7 gap-1 px-2 text-[11px] text-danger hover:bg-danger-soft"
                      >
                        <X className="size-3" aria-hidden />
                        Rechazar
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {/* Partidos por ronda con tabs compactos */}
      {visibleMatches.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-line bg-surface-sunken/50 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {rounds.map((round) => {
              const items = visibleMatches.filter((m) => m.round === round);
              const done = items.filter((m) => m.status === "played").length;
              const active = round === activeRound;
              return (
                <button
                  key={round}
                  type="button"
                  onClick={() => setSelectedRound(round)}
                  className={cn(
                    "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted hover:bg-surface-raised hover:text-foreground",
                  )}
                >
                  <span>
                    {getRoundLabel(tournament.tournamentType, round, maxRound)}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] tabular-nums",
                      active ? "opacity-75" : "text-muted",
                    )}
                  >
                    {done}/{items.length}
                  </span>
                </button>
              );
            })}
          </div>

          <ul className="divide-y divide-line">
            {roundMatches.map((match) => (
              <MatchAdminRow
                key={match.id}
                tournament={tournament}
                match={match}
                onFeedback={onFeedback}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
