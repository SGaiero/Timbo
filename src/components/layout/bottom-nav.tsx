"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, MapPin, Swords, Users } from "lucide-react";
import { cn } from "@/core/utils/cn";

const items = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/canchas", label: "Canchas", icon: MapPin },
  { href: "/buscar-partido", label: "Partidos", icon: Swords },
  { href: "/equipos", label: "Equipos", icon: Users },
  { href: "/reservas", label: "Reservas", icon: CalendarDays },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line/80 bg-background/85 pb-safe backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex w-full max-w-3xl items-stretch justify-between px-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-touch flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors",
                  active ? "text-foreground" : "text-muted hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("size-[18px]", active && "text-accent")}
                  aria-hidden
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
