"use client";

import {
  CheckCircle2,
  ExternalLink,
  PauseCircle,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { VenueStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/core/utils/cn";
import { formatDate } from "@/core/utils/format";
import {
  adminDeleteUser,
  adminSetVenueStatus,
} from "@/features/venues/actions";
import { AdminVenueRequestControls } from "@/features/venues/components/admin-venue-requests";

export type AdminRequestItem = {
  userId: string;
  email: string;
  fullName: string;
  approvalStatus: "pending" | "rejected";
  venueName: string;
  address: string;
  cityLabel: string | null;
  phone: string | null;
  createdAt: string;
};

export type AdminVenueItem = {
  id: string;
  name: string;
  slug: string;
  address: string;
  cityName: string | null;
  phone: string | null;
  status: "draft" | "active" | "suspended";
  mpConnected: boolean;
  courtCount: number;
  bookingCount: number;
  createdAt: string;
};

export type AdminUserItem = {
  id: string;
  fullName: string;
  email: string;
  accountType: "player" | "venue" | null;
  isAdmin: boolean;
  cityName: string | null;
  createdAt: string;
};

type TabId = "requests" | "venues" | "users";

export function AdminWorkspace({
  requests,
  venues,
  users,
  currentUserId,
}: {
  requests: AdminRequestItem[];
  venues: AdminVenueItem[];
  users: AdminUserItem[];
  currentUserId: string;
}) {
  const pendingCount = requests.filter(
    (r) => r.approvalStatus === "pending",
  ).length;
  const [tab, setTab] = useState<TabId>(pendingCount > 0 ? "requests" : "venues");
  const [query, setQuery] = useState("");
  const [venueFilter, setVenueFilter] = useState<
    "all" | "active" | "draft" | "suspended"
  >("all");
  const [userFilter, setUserFilter] = useState<
    "all" | "player" | "venue" | "admin"
  >("all");

  const normalizedQuery = query.trim().toLowerCase();

  const filteredVenues = useMemo(() => {
    return venues.filter((venue) => {
      if (venueFilter !== "all" && venue.status !== venueFilter) return false;
      if (!normalizedQuery) return true;
      return (
        venue.name.toLowerCase().includes(normalizedQuery) ||
        venue.address.toLowerCase().includes(normalizedQuery) ||
        (venue.cityName ?? "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [venues, venueFilter, normalizedQuery]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userFilter === "admin" && !u.isAdmin) return false;
      if (userFilter === "player" && (u.isAdmin || u.accountType === "venue"))
        return false;
      if (userFilter === "venue" && u.accountType !== "venue") return false;
      if (!normalizedQuery) return true;
      return (
        u.fullName.toLowerCase().includes(normalizedQuery) ||
        u.email.toLowerCase().includes(normalizedQuery) ||
        (u.cityName ?? "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [users, userFilter, normalizedQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-line bg-surface p-1">
          {(
            [
              {
                id: "requests" as const,
                label: "Solicitudes",
                count: pendingCount,
                highlight: pendingCount > 0,
              },
              {
                id: "venues" as const,
                label: "Complejos",
                count: venues.length,
                highlight: false,
              },
              {
                id: "users" as const,
                label: "Usuarios",
                count: users.length,
                highlight: false,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
                tab === item.id
                  ? "bg-surface-raised text-foreground"
                  : "text-muted hover:text-foreground",
              )}
            >
              {item.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                  item.highlight
                    ? "bg-warning-soft text-warning"
                    : "bg-surface-sunken text-muted",
                )}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {tab !== "requests" ? (
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                tab === "venues"
                  ? "Buscar complejo o ciudad..."
                  : "Buscar nombre o email..."
              }
              className="h-8 pl-8 text-xs"
            />
          </div>
        ) : null}
      </div>

      {tab === "requests" ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Solicitudes de complejos ({requests.length})
            </span>
          </div>

          {requests.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted">
              No hay solicitudes pendientes ni rechazadas.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {requests.map((req) => (
                <li
                  key={req.userId}
                  className="flex flex-col gap-3 px-3.5 py-3 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-foreground">
                        {req.venueName}
                      </span>
                      <Badge
                        tone={
                          req.approvalStatus === "pending" ? "warning" : "neutral"
                        }
                      >
                        {req.approvalStatus === "pending"
                          ? "Pendiente"
                          : "Rechazada"}
                      </Badge>
                      <span className="text-[11px] text-muted">
                        {formatDate(req.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted">
                      {req.address}
                      {req.cityLabel ? ` · ${req.cityLabel}` : ""}
                      {req.phone ? ` · ${req.phone}` : ""}
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      {req.fullName} · {req.email}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <AdminVenueRequestControls userId={req.userId} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "venues" ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Complejos ({filteredVenues.length})
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "active", label: "Publicados" },
                  { id: "draft", label: "Sin publicar" },
                  { id: "suspended", label: "Suspendidos" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVenueFilter(f.id)}
                  className={cn(
                    "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                    venueFilter === f.id
                      ? "bg-surface-raised text-foreground"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredVenues.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted">
              No hay complejos que coincidan con el filtro.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {filteredVenues.map((venue) => (
                <VenueRow key={venue.id} venue={venue} />
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "users" ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Usuarios ({filteredUsers.length})
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "player", label: "Jugadores" },
                  { id: "venue", label: "Complejos" },
                  { id: "admin", label: "Admins" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={cn(
                    "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                    userFilter === f.id
                      ? "bg-surface-raised text-foreground"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted">
              No hay usuarios que coincidan con el filtro.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {filteredUsers.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  isSelf={u.id === currentUserId}
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}

function VenueRow({ venue }: { venue: AdminVenueItem }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleStatus(nextStatus: "draft" | "active" | "suspended") {
    setError("");
    startTransition(async () => {
      const res = await adminSetVenueStatus(venue.id, nextStatus);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <li className="flex flex-col gap-3 px-3.5 py-3 transition-colors hover:bg-surface-raised/60 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-foreground">
            {venue.name}
          </span>
          <VenueStatusBadge status={venue.status} />
          {venue.mpConnected ? (
            <Badge tone="info">MP conectado</Badge>
          ) : (
            <Badge tone="neutral">Sin MP</Badge>
          )}
          <span className="text-xs tabular-nums text-muted">
            {venue.courtCount} cancha{venue.courtCount === 1 ? "" : "s"} ·{" "}
            {venue.bookingCount} reserva{venue.bookingCount === 1 ? "" : "s"}
          </span>
        </div>
        <p className="text-xs text-muted">
          {venue.address}
          {venue.cityName ? ` · ${venue.cityName}` : ""}
          {venue.phone ? ` · ${venue.phone}` : ""}
        </p>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {venue.status === "active" ? (
          <Link
            href={`/canchas/${venue.slug}`}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-line-strong hover:text-foreground"
          >
            Ver
            <ExternalLink className="size-3" aria-hidden />
          </Link>
        ) : null}

        {venue.status !== "active" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isPending}
            onClick={() => handleStatus("active")}
          >
            <CheckCircle2 className="size-3.5" aria-hidden />
            Publicar
          </Button>
        ) : null}

        {venue.status === "active" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isPending}
            onClick={() => handleStatus("suspended")}
          >
            <PauseCircle className="size-3.5" aria-hidden />
            Suspender
          </Button>
        ) : null}
      </div>
    </li>
  );
}

function UserRow({ user, isSelf }: { user: AdminUserItem; isSelf: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    setError("");
    startTransition(async () => {
      const res = await adminDeleteUser(user.id);
      if (!res.ok) {
        setError(res.error);
        setConfirming(false);
      }
    });
  }

  return (
    <li className="flex flex-col gap-2 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[13px] font-medium text-foreground">
            {user.fullName}
          </span>
          {user.isAdmin ? (
            <Badge tone="accent">Admin</Badge>
          ) : user.accountType === "venue" ? (
            <Badge tone="info">Complejo</Badge>
          ) : (
            <Badge tone="neutral">Jugador</Badge>
          )}
          {isSelf ? <span className="text-[11px] text-muted">(vos)</span> : null}
        </div>
        <p className="truncate text-xs text-muted">
          {user.email}
          {user.cityName ? ` · ${user.cityName}` : ""} · Alta{" "}
          {formatDate(user.createdAt)}
        </p>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>

      {!isSelf && !user.isAdmin ? (
        <div className="flex shrink-0 items-center gap-2">
          {confirming ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={isPending}
                onClick={handleDelete}
              >
                {isPending ? "Eliminando..." : "Confirmar"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isPending}
                onClick={() => setConfirming(false)}
              >
                Cancelar
              </Button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Eliminar a ${user.fullName}`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Eliminar
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}
