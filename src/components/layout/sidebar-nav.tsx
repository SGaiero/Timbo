"use client";

import {
  Building2,
  CalendarDays,
  CalendarRange,
  CreditCard,
  Home,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Swords,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/core/utils/cn";

const playerItems = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/canchas", label: "Canchas", icon: MapPin },
  { href: "/buscar-partido", label: "Partidos", icon: Swords },
  { href: "/torneos", label: "Torneos", icon: Trophy },
  { href: "/equipos", label: "Equipos", icon: Users },
  { href: "/amigos", label: "Amigos", icon: UserCheck },
  { href: "/reservas", label: "Reservas", icon: CalendarDays },
] as const;

const venueItems = [
  { href: "/panel", label: "Agenda", icon: CalendarRange },
  { href: "/panel/reservas", label: "Turnos", icon: CalendarDays },
  { href: "/panel/canchas", label: "Canchas", icon: LayoutGrid },
  { href: "/panel/torneos", label: "Torneos", icon: Trophy },
  { href: "/panel/equipo", label: "Staff", icon: Users },
  { href: "/panel/abono", label: "Cobros", icon: CreditCard },
  { href: "/panel/configuracion", label: "Configuración", icon: Building2 },
] as const;

export function SidebarNav({
  showVenueNav,
  isAdmin,
  pendingBookingsCount = 0,
}: {
  showVenueNav: boolean;
  isAdmin: boolean;
  pendingBookingsCount?: number;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3"
    >
      <div className="space-y-0.5">
        <p className="px-2 pb-1 text-[11px] font-medium text-muted">Jugar</p>
        {playerItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium transition-colors",
                active
                  ? "bg-surface-raised text-foreground"
                  : "text-muted hover:bg-surface-raised/50 hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  active ? "text-accent" : "text-muted",
                )}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </div>

      {showVenueNav ? (
        <div className="space-y-0.5 border-t border-line pt-4">
          <p className="px-2 pb-1 text-[11px] font-medium text-muted">
            Mi complejo
          </p>
          {venueItems.map((item) => {
            const active =
              item.href === "/panel"
                ? pathname === "/panel"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            const showPending =
              item.href === "/panel/reservas" && pendingBookingsCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-surface-raised text-foreground"
                    : "text-muted hover:bg-surface-raised/50 hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-accent" : "text-muted",
                  )}
                  aria-hidden
                />
                <span className="flex-1 truncate">{item.label}</span>
                {showPending ? (
                  <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none text-warning">
                    {pendingBookingsCount > 99 ? "99+" : pendingBookingsCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ) : null}

      {isAdmin ? (
        <div className="space-y-0.5 border-t border-line pt-4">
          <Link
            href="/admin"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-surface-raised text-foreground"
                : "text-muted hover:bg-surface-raised/50 hover:text-foreground",
            )}
          >
            <ShieldCheck className="size-4 shrink-0 text-muted" aria-hidden />
            Admin
          </Link>
        </div>
      ) : null}
    </nav>
  );
}
