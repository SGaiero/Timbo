import { UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUser } from "@/core/auth/session";
import {
  RemoveFriendButton,
  RespondFriendRequestButtons,
} from "@/features/friends/components/friend-request-actions";
import { FriendSearchForm } from "@/features/friends/components/friend-search-form";
import {
  listFriendRequests,
  listMyFriends,
} from "@/features/friends/data/queries";

export const metadata: Metadata = { title: "Amigos" };

export default async function FriendsPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div>
        <PageHeader title="Amigos" />
        <EmptyState
          icon={Users}
          title="Entrá para ver y agregar amigos"
          action={
            <Link
              href="/login?next=/amigos"
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
            >
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const [friends, requests] = await Promise.all([
    listMyFriends(),
    listFriendRequests(),
  ]);

  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Amigos"
        description="Sumá jugadores conocidos para armar tus equipos en un toque."
        action={
          <Link
            href="/equipos"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
          >
            <Users className="size-3.5 text-accent" aria-hidden />
            Mis equipos
          </Link>
        }
      />

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          Agregar amigos
        </div>
        <div className="max-w-lg p-3.5">
          <FriendSearchForm />
        </div>
      </section>

      {incoming.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-accent">
            Solicitudes recibidas ({incoming.length})
          </div>
          <ul className="divide-y divide-line">
            {incoming.map((req) => (
              <li
                key={req.friendshipId}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                    {req.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={req.avatarUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      req.fullName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {req.fullName}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {req.cityName || "Sin ciudad"}
                    </p>
                  </div>
                </div>
                <RespondFriendRequestButtons friendshipId={req.friendshipId} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          Mis amigos ({friends.length})
        </div>
        {friends.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={UserPlus}
              title="Todavía no agregaste amigos"
              description="Buscá por nombre arriba para conectar con los jugadores con los que siempre jugás."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {friends.map((friend) => (
              <li
                key={friend.friendshipId}
                className="flex items-center justify-between gap-3 px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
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
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {friend.fullName}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {friend.cityName || "Sin ciudad"}
                    </p>
                  </div>
                </div>
                <RemoveFriendButton friendshipId={friend.friendshipId} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {outgoing.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            Solicitudes enviadas ({outgoing.length})
          </div>
          <ul className="divide-y divide-line">
            {outgoing.map((req) => (
              <li
                key={req.friendshipId}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                    {req.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={req.avatarUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      req.fullName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {req.fullName}
                    </p>
                    <p className="text-xs text-muted">Pendiente de respuesta</p>
                  </div>
                </div>
                <RemoveFriendButton
                  friendshipId={req.friendshipId}
                  label="Cancelar"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
