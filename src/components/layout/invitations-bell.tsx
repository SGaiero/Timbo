"use client";

import { Bell, CalendarCheck2, Check, Swords, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatDate, formatTime } from "@/core/utils/format";
import { RespondFriendRequestButtons } from "@/features/friends/components/friend-request-actions";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/features/notifications/actions";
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

export type BellBookingNotification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  createdAt: string;
};

export type BellFriendRequest = {
  friendshipId: string;
  fullName: string;
  cityName: string;
};

export function InvitationsBell({
  teamInvitations,
  challengeInvitations,
  bookingNotifications,
  friendRequests = [],
  mode = "app",
}: {
  teamInvitations: BellTeamInvitation[];
  challengeInvitations: BellChallengeInvitation[];
  bookingNotifications: BellBookingNotification[];
  friendRequests?: BellFriendRequest[];
  mode?: "app" | "panel";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const count =
    teamInvitations.length +
    challengeInvitations.length +
    bookingNotifications.length +
    friendRequests.length;

  useEffect(() => {
    if (mode !== "panel") return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 45_000);

    return () => window.clearInterval(interval);
  }, [mode, router]);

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

  async function handleReadOne(id: string) {
    await markNotificationRead(id);
    router.refresh();
  }

  async function handleReadAll() {
    setClearingAll(true);
    await markAllNotificationsRead();
    setClearingAll(false);
    router.refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={
          count > 0 ? `Notificaciones pendientes: ${count}` : "Notificaciones"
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
          aria-label="Notificaciones"
          className="fixed inset-x-3 top-[3.5rem] z-50 overflow-hidden rounded-lg border border-line bg-surface p-3 shadow-float sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-[22rem] sm:max-w-[calc(100vw-2rem)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold tracking-tight">
              Notificaciones{count > 0 ? ` (${count})` : ""}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar notificaciones"
              className="grid size-7 place-items-center rounded-full text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>

          {count === 0 ? (
            <p className="rounded-sm bg-surface-sunken px-3 py-4 text-center text-sm text-muted">
              No tenés notificaciones pendientes.
            </p>
          ) : (
            <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-0.5">
              {bookingNotifications.length > 0 ? (
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Avisos
                    </p>
                    <button
                      type="button"
                      disabled={clearingAll}
                      onClick={handleReadAll}
                      className="text-[11px] font-medium text-accent hover:underline disabled:opacity-50"
                    >
                      {clearingAll ? "Marcando..." : "Marcar leídas"}
                    </button>
                  </div>
                  <ul className="space-y-2">
                    {bookingNotifications.map((notification) => {
                      const isMatch = notification.kind.startsWith("challenge_");
                      const Icon = isMatch ? Swords : CalendarCheck2;
                      return (
                      <li
                        key={notification.id}
                        className="rounded-sm border border-line bg-surface-sunken p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={notification.href ?? "/reservas"}
                            onClick={() => {
                              setOpen(false);
                              void handleReadOne(notification.id);
                            }}
                            className="flex min-w-0 items-start gap-2 text-left hover:underline"
                          >
                            <Icon
                              className="mt-0.5 size-3.5 shrink-0 text-accent"
                              aria-hidden
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold">
                                {notification.title}
                              </span>
                              {notification.body ? (
                                <span className="block text-xs text-muted">
                                  {notification.body}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleReadOne(notification.id)}
                            aria-label="Marcar como leída"
                            title="Marcar como leída"
                            className="grid size-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
                          >
                            <Check className="size-3" aria-hidden />
                          </button>
                        </div>
                      </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}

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

              {friendRequests.length > 0 ? (
                <section className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Solicitudes de amistad
                  </p>
                  <ul className="space-y-2">
                    {friendRequests.map((request) => (
                      <li
                        key={request.friendshipId}
                        className="rounded-sm border border-line bg-surface-sunken p-2.5"
                      >
                        <Link
                          href="/amigos"
                          onClick={() => setOpen(false)}
                          className="text-sm font-semibold hover:underline"
                        >
                          {request.fullName}
                        </Link>
                        <p className="text-xs text-muted">
                          {request.cityName || "Sin ciudad"}
                        </p>
                        <div className="mt-2 flex justify-end">
                          <RespondFriendRequestButtons
                            friendshipId={request.friendshipId}
                            compact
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
                    Para jugar un partido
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
            {mode === "panel" ? (
              <>
                <Link
                  href="/panel/reservas"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Turnos
                </Link>
                <Link
                  href="/panel"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Agenda
                </Link>
                <Link
                  href="/panel/canchas"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Canchas
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/reservas"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Mis reservas
                </Link>
                <Link
                  href="/equipos"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Equipos
                </Link>
                <Link
                  href="/amigos"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Amigos
                </Link>
                <Link
                  href="/buscar-partido"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Partidos
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
