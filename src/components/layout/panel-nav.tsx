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
  { href: "/panel/abono", label: "Abono", icon: CreditCard },
  { href: "/panel/configuracion", label: "Mi complejo", icon: Building2 },
] as const;

export function PanelNav({ variant = "bar" }: { variant?: "bar" | "sidebar" }) {
  const pathname = usePathname();
  const sidebar = variant === "sidebar";

  return (
    <nav
      aria-label="Navegación del complejo"
      className={cn(
        sidebar
          ? "flex flex-col gap-1 p-3"
          : "sticky top-16 z-10 border-b border-line bg-background/90 backdrop-blur md:hidden",
      )}
    >
      {sidebar ? (
        <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-muted">
          Modo complejo
        </p>
      ) : null}
      <ul
        className={cn(
          sidebar
            ? "flex flex-col gap-1"
            : "mx-auto flex w-full gap-1 overflow-x-auto px-2 py-2",
        )}
      >
        {items.map((item) => {
          const active =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className={sidebar ? "w-full" : undefined}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-touch items-center gap-2 whitespace-nowrap text-sm font-medium transition-colors",
                  sidebar
                    ? "w-full rounded-md px-3 py-2"
                    : "rounded-full px-3",
                  active
                    ? sidebar
                      ? "bg-accent-soft text-accent"
                      : "bg-accent text-accent-contrast"
                    : "text-muted hover:bg-surface hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
