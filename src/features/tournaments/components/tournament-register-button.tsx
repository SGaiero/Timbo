"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Select } from "@/components/ui/select";
import {
  registerTeamForTournament,
  withdrawTeamFromTournament,
} from "@/features/tournaments/actions";
import { TournamentTeamStatusBadge } from "@/features/tournaments/components/tournament-badges";
import type { TournamentTeamStatus } from "@/features/tournaments/utils";

export function TournamentRegisterButton({
  tournamentId,
  isOpen,
  isLoggedIn,
  myTeams,
  myEntries,
}: {
  tournamentId: string;
  isOpen: boolean;
  isLoggedIn: boolean;
  myTeams: Array<{ id: string; name: string; format: string }>;
  myEntries: Array<{ teamId: string; teamName: string; status: TournamentTeamStatus }>;
}) {
  const registeredIds = new Set(myEntries.map((e) => e.teamId));
  const availableTeams = myTeams.filter((t) => !registeredIds.has(t.id));

  const [selectedTeamId, setSelectedTeamId] = useState(
    availableTeams[0]?.id ?? "",
  );
  const [feedback, setFeedback] = useState<{
    status: "idle" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  function handleRegister() {
    if (!selectedTeamId) return;
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await registerTeamForTournament(
        tournamentId,
        selectedTeamId,
      );
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({
        status: "success",
        message: "Solicitud enviada. El complejo te avisará cuando la apruebe.",
      });
    });
  }

  function handleWithdraw(teamId: string) {
    setFeedback({ status: "idle", message: "" });
    startTransition(async () => {
      const result = await withdrawTeamFromTournament(tournamentId, teamId);
      if (!result.ok) {
        setFeedback({ status: "error", message: result.error });
        return;
      }
      setFeedback({ status: "success", message: "Inscripción retirada." });
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
        Inscripción
      </h2>

      {myEntries.length > 0 ? (
        <ul className="space-y-2">
          {myEntries.map((entry) => (
            <li
              key={entry.teamId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-sunken/50 px-3 py-2 text-xs"
            >
              <span className="font-medium text-foreground">{entry.teamName}</span>
              <div className="flex items-center gap-2">
                <TournamentTeamStatusBadge status={entry.status} />
                {entry.status === "pending" ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => handleWithdraw(entry.teamId)}
                    className="text-[11px] font-medium text-muted hover:text-danger disabled:opacity-50"
                  >
                    Retirar
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {isOpen ? (
        !isLoggedIn ? (
          <Link
            href={`/login?next=/torneos/${tournamentId}`}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-contrast transition-opacity hover:opacity-90"
          >
            Iniciá sesión para inscribir tu equipo
          </Link>
        ) : availableTeams.length > 0 ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="sm:flex-1"
            >
              {availableTeams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name} ({team.format.toUpperCase()})
                </option>
              ))}
            </Select>
            <Button
              type="button"
              onClick={handleRegister}
              disabled={pending || !selectedTeamId}
              className="shrink-0"
            >
              {pending ? "Enviando..." : "Inscribir equipo"}
            </Button>
          </div>
        ) : myTeams.length === 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-muted">
              Necesitás ser capitán de un equipo para inscribirte.
            </p>
            <Link
              href="/equipos"
              className="inline-flex h-9 items-center rounded-lg border border-line bg-surface-sunken px-3 text-xs font-medium text-foreground hover:border-line-strong"
            >
              Crear equipo
            </Link>
          </div>
        ) : null
      ) : (
        <p className="text-xs text-muted">
          La inscripción no está abierta en este momento.
        </p>
      )}

      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
