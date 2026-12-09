"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/core/utils/cn";

const items = [
  { href: "/panel", label: "Agenda" },
  { href: "/panel/canchas", label: "Canchas" },
  { href: "/panel/reservas", label: "Reservas" },
  { href: "/panel/equipo", label: "Staff" },
  { href: "/panel/configuracion", label: "Mi complejo" },
] as const;

export function PanelNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación del complejo"
      className="sticky top-14 z-10 border-b border-line bg-background/90 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-3xl gap-1 overflow-x-auto px-2 py-2">
        {items.map((item) => {
          const active =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-touch items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-contrast"
                    : "text-muted hover:bg-surface hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
