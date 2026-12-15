"use client";

import { Check, Loader2, Search, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { invitePlayer, searchPlayers } from "@/features/teams/actions";
import type { PlayerSearchResult } from "@/features/teams/data/queries";

export type InviteFriendOption = {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  cityName: string;
  hasPendingInvitation: boolean;
};

type Feedback = { status: "idle" | "success" | "error"; message: string };

export function InvitePlayerForm({
  teamId,
  friends = [],
}: {
  teamId: string;
  friends?: InviteFriendOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlayerSearchResult[] | null>(null);
  const [invitedFriendIds, setInvitedFriendIds] = useState<Set<string>>(
    () => new Set(),
  );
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
        const players = await searchPlayers(teamId, value);
        setResults(players);
      } catch {
        setFeedback({ status: "error", message: "No pudimos buscar jugadores." });
      }
    });
  }

  async function handleInvite(player: {
    profileId: string;
    fullName: string;
  }) {
    setInvitingId(player.profileId);
    setFeedback({ status: "idle", message: "" });
    try {
      const result = await invitePlayer(teamId, player.profileId);
      if (result.status === "error") {
        setFeedback({ status: "error", message: result.message });
        return;
      }
      setInvitedFriendIds((prev) => {
        const next = new Set(prev);
        next.add(player.profileId);
        return next;
      });
      setResults((current) =>
        current?.map((item) =>
          item.profileId === player.profileId
            ? { ...item, hasPendingInvitation: true }
            : item,
        ) ?? null,
      );
      setFeedback({
        status: "success",
        message: `Invitación enviada a ${player.fullName}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ status: "error", message: "No pudimos enviar la invitación." });
    } finally {
      setInvitingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {friends.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Tus amigos
          </p>
          <ul className="divide-y divide-line rounded-sm border border-line">
            {friends.map((friend) => {
              const invited =
                friend.hasPendingInvitation ||
                invitedFriendIds.has(friend.profileId);
              return (
                <li
                  key={friend.profileId}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                      {friend.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={friend.avatarUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        friend.fullName.charAt(0).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {friend.fullName}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {friend.cityName || "Sin ciudad"}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={invited || invitingId === friend.profileId}
                    onClick={() => handleInvite(friend)}
                  >
                    {invited ? (
                      <Check className="size-4" aria-hidden />
                    ) : invitingId === friend.profileId ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <UserPlus className="size-4" aria-hidden />
                    )}
                    {invited ? "Invitado" : "Invitar"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <form onSubmit={handleSearch} className="flex flex-col gap-1.5">
        <Label htmlFor={`player-search-${teamId}`}>Buscar jugador por nombre</Label>
        <div className="flex gap-2">
          <Input
            id={`player-search-${teamId}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre o apellido"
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
            No encontramos jugadores con ese nombre. Si todavía no tiene cuenta, usá el
            link de invitación.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-sm border border-line">
            {results.map((player) => (
              <li
                key={player.profileId}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                    {player.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={player.avatarUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      player.fullName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{player.fullName}</p>
                    <p className="truncate text-xs text-muted">
                      {player.cityName || "Sin ciudad"}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={
                    player.hasPendingInvitation ||
                    invitingId === player.profileId
                  }
                  onClick={() => handleInvite(player)}
                >
                  {player.hasPendingInvitation ? (
                    <Check className="size-4" aria-hidden />
                  ) : invitingId === player.profileId ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <UserPlus className="size-4" aria-hidden />
                  )}
                  {player.hasPendingInvitation ? "Invitado" : "Invitar"}
                </Button>
              </li>
            ))}
          </ul>
        )
      ) : null}

      <FormAlert status={feedback.status} message={feedback.message} />
    </div>
  );
}
