"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarDays,
  CalendarRange,
  CreditCard,
  LayoutGrid,
  Users,
} from "lucide-react";
import { cn } from "@/core/utils/cn";

const items = [
  { href: "/panel", label: "Agenda", icon: CalendarRange },
  { href: "/panel/canchas", label: "Canchas", icon: LayoutGrid },
  { href: "/panel/reservas", label: "Reservas", icon: CalendarDays },
  { href: "/panel/equipo", label: "Staff", icon: Users },
  { href: "/panel/abono", label: "Cobros", icon: CreditCard },
  { href: "/panel/configuracion", label: "Mi complejo", icon: Building2 },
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

  return (
    <nav
      aria-label="Navegación del complejo"
      className={cn(
        sidebar
          ? "flex flex-col gap-1 p-3.5"
          : "sticky top-12 z-10 border-b border-line bg-background/85 backdrop-blur-md md:hidden",
      )}
    >
      {sidebar ? (
        <p className="px-2.5 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-muted">
          Complejo
        </p>
      ) : null}
      <ul
        className={cn(
          sidebar
            ? "flex flex-col gap-0.5"
            : "mx-auto flex w-full gap-1.5 overflow-x-auto px-3 py-2",
        )}
      >
        {items.map((item) => {
          const active =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const showPending =
            item.href === "/panel/reservas" && pendingBookingsCount > 0;
          return (
            <li key={item.href} className={sidebar ? "w-full" : undefined}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-medium transition-colors",
                  sidebar
                    ? "h-9 w-full rounded-lg px-2.5"
                    : "h-8 rounded-lg px-3",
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
