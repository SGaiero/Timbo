import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentProfile } from "@/core/auth/session";
import { signOut } from "@/features/auth/actions";

import { countMyPendingVenueBookings } from "@/features/bookings/data/queries";

export async function WorkspaceSidebar() {
  const profile = await getCurrentProfile();
  const initial = profile?.fullName.trim().charAt(0).toUpperCase() || "T";
  const pendingBookingsCount =
    profile?.accountType === "venue" ? await countMyPendingVenueBookings() : 0;

  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface md:flex">
      <div className="flex h-12 items-center justify-between border-b border-line px-3.5">
        <Link href="/inicio" className="flex items-center">
          <BrandLogo />
        </Link>
        <ThemeToggle />
      </div>

      <SidebarNav
        showVenueNav={profile?.accountType === "venue"}
        isAdmin={Boolean(profile?.isAdmin)}
        pendingBookingsCount={pendingBookingsCount}
      />

      <div className="border-t border-line p-2.5">
        {profile ? (
          <div className="flex items-center gap-1.5">
            <Link
              href="/perfil"
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 transition-colors hover:bg-surface-raised"
            >
              <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatarUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <span aria-hidden>{initial}</span>
                )}
              </span>
              <span className="truncate text-xs font-medium text-foreground">
                {profile.fullName}
              </span>
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                <LogOut className="size-3.5" aria-hidden />
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-line bg-background text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
          >
            <LogIn className="size-3.5" aria-hidden />
            Entrar
          </Link>
        )}
      </div>
    </aside>
  );
}
