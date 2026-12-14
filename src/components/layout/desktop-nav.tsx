"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/core/utils/cn";

const playerItems = [
  { href: "/inicio", label: "Inicio" },
  { href: "/canchas", label: "Canchas" },
  { href: "/buscar-partido", label: "Partidos" },
  { href: "/equipos", label: "Equipos" },
  { href: "/reservas", label: "Reservas" },
] as const;

const venueItems = [
  { href: "/panel", label: "Panel" },
  { href: "/panel/reservas", label: "Reservas" },
  { href: "/panel/canchas", label: "Canchas" },
  { href: "/inicio", label: "Modo jugador" },
] as const;

export function DesktopNav({ venueMode = false }: { venueMode?: boolean }) {
  const pathname = usePathname();
  const items = venueMode ? venueItems : playerItems;

  return (
    <nav aria-label="Navegación principal" className="hidden md:block">
      <ul className="flex items-center gap-6">
        {items.map((item) => {
          const active =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-16 items-center text-[13px] font-medium transition-colors",
                  active
                    ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-foreground"
                    : "text-muted hover:text-foreground",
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
