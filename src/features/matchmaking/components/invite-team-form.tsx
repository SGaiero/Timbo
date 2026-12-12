"use client";

import { Check, Loader2, Search, Swords } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { inviteTeam, searchChallengeTeams } from "@/features/matchmaking/actions";
import type { TeamSearchResult } from "@/features/matchmaking/data/queries";

type Feedback = { status: "idle" | "success" | "error"; message: string };

export function InviteTeamForm({ challengeId }: { challengeId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TeamSearchResult[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback>({ status: "idle", message: "" });
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [isSearching, startSearch] = useTransition();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2) {
      setFeedback({ status: "error", message: "Escribí al menos 2 letras." });
      setResults(null);
      return;
    }

    setFeedback({ status: "idle", message: "" });
    startSearch(async () => {
      try {
        const teams = await searchChallengeTeams(challengeId, value);
        setResults(teams);
      } catch {
        setFeedback({ status: "error", message: "No pudimos buscar equipos." });
      }
    });
  }

  async function handleInvite(team: TeamSearchResult) {
    setInvitingId(team.teamId);
    setFeedback({ status: "idle", message: "" });
    try {
      const result = await inviteTeam(challengeId, team.teamId);
      if (result.status === "error") {
        setFeedback({ status: "error", message: result.message });
        return;
      }
      setResults((current) =>
        current?.map((item) =>
          item.teamId === team.teamId
            ? { ...item, hasPendingInvitation: true }
            : item,
        ) ?? null,
      );
      setFeedback({
        status: "success",
        message: `Invitación enviada a ${team.name}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ status: "error", message: "No pudimos enviar la invitación." });
    } finally {
      setInvitingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSearch} className="flex flex-col gap-1.5">
        <Label htmlFor={`team-search-${challengeId}`}>Buscar rival por nombre</Label>
        <div className="flex gap-2">
          <Input
            id={`team-search-${challengeId}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre del equipo"
            autoComplete="off"
            className="flex-1"
          />
          <Button type="submit" variant="secondary" disabled={isSearching}>
            {isSearching ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Search className="size-4" aria-hidden />
            )}
            Buscar
          </Button>
        </div>
      </form>

      {results !== null ? (
        results.length === 0 ? (
          <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-muted">
            No encontramos equipos con ese nombre en tu formato. Probá con otro nombre.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-sm border border-line">
            {results.map((team) => {
              const unavailable =
                team.hasPendingInvitation || team.hasApplication;
              return (
                <li
                  key={team.teamId}
                  className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold">{team.name}</p>
                      <FormatBadge format={team.format} />
                      {team.hasApplication ? (
                        <Badge tone="success">Ya postulado</Badge>
                      ) : team.hasPendingInvitation ? (
                        <Badge tone="info">Invitación enviada</Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {team.cityName || "Sin ciudad"} · {team.memberCount} jugador
                      {team.memberCount === 1 ? "" : "es"}
                      {team.captainName ? ` · Capitán: ${team.captainName}` : ""}
                    </p>
                    {team.description ? (
                      <p className="truncate text-xs text-foreground-secondary">
                        {team.description}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={unavailable || invitingId === team.teamId}
                    onClick={() => handleInvite(team)}
                  >
                    {team.hasPendingInvitation ? (
                      <Check className="size-4" aria-hidden />
                    ) : invitingId === team.teamId ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Swords className="size-4" aria-hidden />
                    )}
                    {team.hasPendingInvitation
                      ? "Invitado"
                      : team.hasApplication
                        ? "Postulado"
                        : "Invitar"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )
      ) : null}

      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
