"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarDays,
  CalendarRange,
  CreditCard,
  LayoutGrid,
  MoreHorizontal,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/core/utils/cn";

const items = [
  { href: "/panel", label: "Agenda", icon: CalendarRange },
  { href: "/panel/canchas", label: "Canchas", icon: LayoutGrid },
  { href: "/panel/reservas", label: "Reservas", icon: CalendarDays },
  { href: "/panel/torneos", label: "Torneos", icon: Trophy },
  { href: "/panel/equipo", label: "Staff", icon: Users },
  { href: "/panel/abono", label: "Cobros", icon: CreditCard },
  { href: "/panel/configuracion", label: "Mi complejo", icon: Building2 },
] as const;

const mobilePrimaryItems = [
  { href: "/panel", label: "Agenda", icon: CalendarRange },
  { href: "/panel/canchas", label: "Canchas", icon: LayoutGrid },
  { href: "/panel/reservas", label: "Reservas", icon: CalendarDays },
  { href: "/panel/abono", label: "Cobros", icon: CreditCard },
] as const;

const mobileMoreItems = [
  { href: "/panel/torneos", label: "Torneos", icon: Trophy },
  { href: "/panel/configuracion", label: "Mi complejo", icon: Building2 },
  { href: "/panel/equipo", label: "Staff", icon: Users },
] as const;

export function PanelNav({
  variant = "bar",
  pendingBookingsCount = 0,
}: {
  variant?: "bar" | "sidebar";
  pendingBookingsCount?: number;
}) {
  const pathname = usePathname();
  const sidebar = variant === "sidebar";
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMoreOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  if (!sidebar) {
    const moreActive = mobileMoreItems.some((item) =>
      pathname.startsWith(item.href),
    );

    return (
      <>
        {moreOpen ? (
          <div
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] md:hidden"
            onClick={() => setMoreOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Más opciones del complejo"
              className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl border-t border-line bg-surface px-4 pb-safe pt-3 shadow-float"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Complejo
                </span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Cerrar menú"
                  className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface-raised hover:text-foreground"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <ul className="space-y-1 pb-4">
                {mobileMoreItems.map((item) => {
                  const active = pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                          active
                            ? "bg-surface-raised text-foreground"
                            : "text-foreground-secondary hover:bg-surface-raised/60 hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active ? "text-accent" : "text-muted",
                          )}
                          aria-hidden
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ) : null}

        <nav
          aria-label="Navegación del complejo"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line/80 bg-background/85 pb-safe backdrop-blur-md md:hidden"
        >
          <ul className="mx-auto flex w-full max-w-3xl items-center justify-around px-2">
            {mobilePrimaryItems.map((item) => {
              const active =
                item.href === "/panel"
                  ? pathname === "/panel"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              const showPending =
                item.href === "/panel/reservas" && pendingBookingsCount > 0;
              return (
                <li key={item.href} className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex min-touch w-full flex-col items-center justify-center gap-1 py-2.5 text-center text-[11px] font-medium leading-none transition-colors",
                      active
                        ? "text-foreground"
                        : "text-muted hover:text-foreground",
                    )}
                  >
                    <span className="relative">
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0",
                          active && "text-accent",
                        )}
                        aria-hidden
                      />
                      {showPending ? (
                        <span className="absolute -right-2 -top-1 rounded-full bg-warning px-1 text-[9px] font-bold leading-3 text-background tabular-nums">
                          {pendingBookingsCount > 99
                            ? "99+"
                            : pendingBookingsCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}

            <li className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-expanded={moreOpen}
                aria-haspopup="dialog"
                className={cn(
                  "relative flex min-touch w-full flex-col items-center justify-center gap-1 py-2.5 text-center text-[11px] font-medium leading-none transition-colors",
                  moreActive
                    ? "text-foreground"
                    : "text-muted hover:text-foreground",
                )}
              >
                <MoreHorizontal
                  className={cn(
                    "size-[18px] shrink-0",
                    moreActive && "text-accent",
                  )}
                  aria-hidden
                />
                <span className="truncate">Más</span>
              </button>
            </li>
          </ul>
        </nav>
      </>
    );
  }

  return (
    <nav aria-label="Navegación del complejo" className="flex flex-col gap-1 p-3.5">
      <p className="px-2.5 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-muted">
        Complejo
      </p>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const showPending =
            item.href === "/panel/reservas" && pendingBookingsCount > 0;
          return (
            <li key={item.href} className="w-full">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 w-full items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-surface-raised text-foreground"
                    : "text-muted hover:bg-surface hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-accent" : "text-muted",
                  )}
                  aria-hidden
                />
                <span>{item.label}</span>
                {showPending ? (
                  <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none text-warning">
                    {pendingBookingsCount > 99 ? "99+" : pendingBookingsCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
