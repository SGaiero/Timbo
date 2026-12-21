"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
  maxRound,
  onFeedback,
}: {
  tournament: TournamentDetail;
  match: TournamentMatchEntry;
  maxRound: number;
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
  const [pending, startTransition] = useTransition();

  if (match.status === "bye") return null;

  const canScore = Boolean(match.homeTeamId && match.awayTeamId);
  const isDraw =
    homeScore !== "" &&
    awayScore !== "" &&
    Number(homeScore) === Number(awayScore);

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
      onFeedback("success", "Horario actualizado.");
    });
  }

  return (
    <li className="space-y-2.5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          {getRoundLabel(tournament.tournamentType, match.round, maxRound)}
        </span>
        {match.status === "played" ? (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
            Jugado
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <span className="truncate text-right text-xs font-medium text-foreground sm:text-sm">
          {match.homeTeamName ?? "A definir"}
        </span>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            value={homeScore}
            disabled={!canScore || pending}
            onChange={(e) => setHomeScore(e.target.value)}
            aria-label="Goles local"
            className="h-8 w-12 px-1.5 text-center text-xs tabular-nums"
          />
          <span className="text-xs text-muted">-</span>
          <Input
            type="number"
            min={0}
            value={awayScore}
            disabled={!canScore || pending}
            onChange={(e) => setAwayScore(e.target.value)}
            aria-label="Goles visitante"
            className="h-8 w-12 px-1.5 text-center text-xs tabular-nums"
          />
        </div>
        <span className="truncate text-left text-xs font-medium text-foreground sm:text-sm">
          {match.awayTeamName ?? "A definir"}
        </span>
      </div>

      {tournament.tournamentType === "knockout" && isDraw && canScore ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted">Ganador por penales:</span>
          <Select
            value={winnerId}
            onChange={(e) => setWinnerId(e.target.value)}
            className="h-8 w-auto min-w-36 text-xs"
          >
            <option value="">Elegir equipo...</option>
            <option value={match.homeTeamId ?? ""}>{match.homeTeamName}</option>
            <option value={match.awayTeamId ?? ""}>{match.awayTeamName}</option>
          </Select>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          className="h-8 w-auto min-w-44 text-xs"
        />
        {tournament.venueCourts.length > 0 ? (
          <Select
            value={courtId}
            onChange={(e) => setCourtId(e.target.value)}
            className="h-8 w-auto min-w-32 text-xs"
          >
            <option value="">Sin cancha</option>
            {tournament.venueCourts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={saveSchedule}
          className="h-8 px-2.5 text-xs"
        >
          Guardar horario
        </Button>
        {canScore ? (
          <Button
            type="button"
            disabled={pending}
            onClick={saveResult}
            className="h-8 px-3 text-xs"
          >
            Guardar resultado
          </Button>
        ) : null}
      </div>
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

  const approvedCount = tournament.teams.filter(
    (t) => t.status === "approved",
  ).length;
  const maxRound =
    tournament.matches.length > 0
      ? Math.max(...tournament.matches.map((m) => m.round))
      : 1;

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
    <div className="space-y-5">
      <FormAlert status={feedback.status} message={feedback.message} />

      {/* Controles principales */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={tournament.status}
            disabled={pending}
            onChange={(e) =>
              handleStatusChange(e.target.value as TournamentStatus)
            }
            className="h-9 w-auto min-w-44 text-xs"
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
            className="h-9 gap-1.5 text-xs"
          >
            <Sparkles className="size-3.5" aria-hidden />
            {tournament.matches.length > 0
              ? "Regenerar fixture"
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
          className="h-9 gap-1.5 text-xs text-danger hover:bg-danger-soft"
        >
          <Trash2 className="size-3.5" aria-hidden />
          Eliminar
        </Button>
      </section>

      {/* Equipos inscriptos */}
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-surface-sunken/60 px-4 py-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Equipos ({approvedCount} / {tournament.maxTeams} aprobados)
          </h2>
        </div>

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
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-foreground">
                    {entry.teamName}
                  </span>
                  <TournamentTeamStatusBadge status={entry.status} />
                </div>

                <div className="flex items-center gap-1.5">
                  {entry.status !== "approved" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={pending}
                      onClick={() => handleTeamDecision(entry.id, true)}
                      className="h-8 gap-1 px-2.5 text-xs"
                    >
                      <Check className="size-3.5 text-accent" aria-hidden />
                      Aprobar
                    </Button>
                  ) : null}
                  {entry.status !== "rejected" ? (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => handleTeamDecision(entry.id, false)}
                      className="h-8 gap-1 px-2.5 text-xs text-danger hover:bg-danger-soft"
                    >
                      <X className="size-3.5" aria-hidden />
                      Rechazar
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Partidos y resultados */}
      {tournament.matches.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line bg-surface-sunken/60 px-4 py-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Partidos y resultados
            </h2>
          </div>
          <ul className="divide-y divide-line">
            {tournament.matches.map((match) => (
              <MatchAdminRow
                key={match.id}
                tournament={tournament}
                match={match}
                maxRound={maxRound}
                onFeedback={onFeedback}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
