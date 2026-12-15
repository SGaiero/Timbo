"use client";

import { Check, Clock, Loader2, Search, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import {
  searchFriendCandidates,
  sendFriendRequest,
} from "@/features/friends/actions";
import type { FriendSearchResult } from "@/features/friends/data/queries";

export function FriendSearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FriendSearchResult[] | null>(null);
  const [feedback, setFeedback] = useState<{
    status: "idle" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });
  const [pendingId, setPendingId] = useState<string | null>(null);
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
        const players = await searchFriendCandidates(value);
        setResults(players);
      } catch {
        setFeedback({ status: "error", message: "No pudimos buscar jugadores." });
      }
    });
  }

  async function handleAdd(player: FriendSearchResult) {
    setPendingId(player.profileId);
    setFeedback({ status: "idle", message: "" });

    const res = await sendFriendRequest(player.profileId);
    setPendingId(null);

    if (!res.ok) {
      setFeedback({ status: "error", message: res.error });
      return;
    }

    setResults(
      (current) =>
        current?.map((item) =>
          item.profileId === player.profileId
            ? {
                ...item,
                friendshipId: res.data.id,
                friendshipStatus: res.data.status,
                isRequester: true,
              }
            : item,
        ) ?? null,
    );

    setFeedback({
      status: "success",
      message:
        res.data.status === "accepted"
          ? `¡Ya sos amigo de ${player.fullName}!`
          : `Solicitud enviada a ${player.fullName}.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSearch} className="flex flex-col gap-1.5">
        <Label htmlFor="friend-search">Buscar jugadores por nombre</Label>
        <div className="flex gap-2">
          <Input
            id="friend-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre o apellido..."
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
          <p className="rounded-md bg-surface-sunken px-3 py-2.5 text-xs text-muted">
            No encontramos jugadores con ese nombre.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {results.map((player) => {
              const isFriend = player.friendshipStatus === "accepted";
              const isPending = player.friendshipStatus === "pending";
              const incomingFromThem = isPending && !player.isRequester;

              return (
                <li
                  key={player.profileId}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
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
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {player.fullName}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {player.cityName || "Sin ciudad"}
                      </p>
                    </div>
                  </div>

                  {isFriend ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <Check className="size-3.5" aria-hidden />
                      Amigos
                    </span>
                  ) : isPending && !incomingFromThem ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                      <Clock className="size-3.5" aria-hidden />
                      Enviada
                    </span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant={incomingFromThem ? "primary" : "secondary"}
                      disabled={pendingId === player.profileId}
                      onClick={() => handleAdd(player)}
                    >
                      {pendingId === player.profileId ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      ) : (
                        <UserPlus className="size-3.5" aria-hidden />
                      )}
                      {incomingFromThem ? "Aceptar" : "Agregar"}
                    </Button>
                  )}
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
