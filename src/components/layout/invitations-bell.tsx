"use client";

import { Bell, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDate, formatTime } from "@/core/utils/format";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import { RespondTeamInvitationButtons } from "@/features/teams/components/respond-team-invitation-buttons";

export type BellTeamInvitation = {
  id: string;
  teamId: string;
  teamName: string;
  teamFormat: string;
  teamCityName: string;
  message: string | null;
};

export type BellChallengeInvitation = {
  id: string;
  challengeId: string;
  homeTeamName: string;
  homeTeamFormat: string;
  cityName: string;
  windowStart: string;
  windowEnd: string;
  message: string | null;
};

export function InvitationsBell({
  teamInvitations,
  challengeInvitations,
}: {
  teamInvitations: BellTeamInvitation[];
  challengeInvitations: BellChallengeInvitation[];
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const count = teamInvitations.length + challengeInvitations.length;

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={
          count > 0
            ? `Invitaciones pendientes: ${count}`
            : "Invitaciones pendientes"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell className="size-4" aria-hidden />
        {count > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-background">
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Invitaciones pendientes"
          className="absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-3 shadow-card"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold tracking-tight">
              Invitaciones{count > 0 ? ` (${count})` : ""}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar invitaciones"
              className="grid size-7 place-items-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>

          {count === 0 ? (
            <p className="rounded-sm bg-surface-sunken px-3 py-4 text-center text-sm text-muted">
              No tenés invitaciones pendientes.
            </p>
          ) : (
            <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-0.5">
              {teamInvitations.length > 0 ? (
                <section className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Para sumarte a un equipo
                  </p>
                  <ul className="space-y-2">
                    {teamInvitations.map((invitation) => (
                      <li
                        key={invitation.id}
                        className="rounded-sm border border-line bg-surface-sunken p-2.5"
                      >
                        <Link
                          href={`/equipos/${invitation.teamId}`}
                          onClick={() => setOpen(false)}
                          className="text-sm font-semibold hover:underline"
                        >
                          {invitation.teamName}
                        </Link>
                        <p className="text-xs text-muted">
                          {invitation.teamCityName || "Sin ciudad"} ·{" "}
                          {invitation.teamFormat.toUpperCase()}
                        </p>
                        {invitation.message ? (
                          <p className="mt-1 text-xs italic text-foreground-secondary">
                            “{invitation.message}”
                          </p>
                        ) : null}
                        <div className="mt-2 flex justify-end">
                          <RespondTeamInvitationButtons
                            invitationId={invitation.id}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {challengeInvitations.length > 0 ? (
                <section className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Para jugar un desafío
                  </p>
                  <ul className="space-y-2">
                    {challengeInvitations.map((invitation) => (
                      <li
                        key={invitation.id}
                        className="rounded-sm border border-line bg-surface-sunken p-2.5"
                      >
                        <Link
                          href={`/buscar-partido/${invitation.challengeId}`}
                          onClick={() => setOpen(false)}
                          className="text-sm font-semibold hover:underline"
                        >
                          {invitation.homeTeamName}
                        </Link>
                        <p className="text-xs text-muted">
                          {formatDate(invitation.windowStart)} ·{" "}
                          {formatTime(invitation.windowStart)} a{" "}
                          {formatTime(invitation.windowEnd)}
                        </p>
                        <p className="text-xs text-muted">
                          {invitation.cityName || "Sin ciudad"} ·{" "}
                          {invitation.homeTeamFormat.toUpperCase()}
                        </p>
                        {invitation.message ? (
                          <p className="mt-1 text-xs italic text-foreground-secondary">
                            “{invitation.message}”
                          </p>
                        ) : null}
                        <div className="mt-2 flex justify-end">
                          <RespondChallengeInvitationButtons
                            invitationId={invitation.id}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2">
            <Link
              href="/equipos"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-accent hover:underline"
            >
              Ver equipos
            </Link>
            <Link
              href="/buscar-partido"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-accent hover:underline"
            >
              Ver partidos
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
