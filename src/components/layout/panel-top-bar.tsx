import { ArrowLeftRight, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { InvitationsBell } from "@/components/layout/invitations-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentProfile } from "@/core/auth/session";
import { signOut } from "@/features/auth/actions";
import { listMyChallengeInvitations } from "@/features/matchmaking/data/queries";
import { listUnreadBookingNotifications } from "@/features/notifications/queries";
import { listMyTeamInvitations, listMyTeams } from "@/features/teams/data/queries";

export async function PanelTopBar() {
  const profile = await getCurrentProfile();
  const initial = profile?.fullName.trim().charAt(0).toUpperCase() || "T";

  const [teamInvitations, teams, bookingNotifications] = profile
    ? await Promise.all([
        listMyTeamInvitations(),
        listMyTeams(),
        listUnreadBookingNotifications(),
      ])
    : [[], [], []];
  const challengeInvitations = profile
    ? await listMyChallengeInvitations(
        teams.filter((team) => team.role === "captain").map((team) => team.id),
      )
    : [];

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-4 md:px-6 lg:px-8">
        <Link href="/panel" className="flex shrink-0 items-center gap-2">
          <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-black text-accent-contrast">
            T
          </span>
          <span className="text-lg font-bold tracking-tight">Timbo</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/inicio"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs font-medium text-foreground-secondary transition-colors hover:bg-surface-raised hover:text-foreground"
          >
            <ArrowLeftRight className="size-3.5 text-accent" aria-hidden />
            Modo jugador
          </Link>

          {profile?.isAdmin ? (
            <Link
              href="/admin"
              className="hidden h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground sm:inline-flex"
            >
              <ShieldCheck className="size-3.5" aria-hidden />
              Admin
            </Link>
          ) : null}

          <ThemeToggle />

          {profile ? (
            <>
              <InvitationsBell
                teamInvitations={teamInvitations.map((invitation) => ({
                  id: invitation.id,
                  teamId: invitation.teamId,
                  teamName: invitation.teamName,
                  teamFormat: invitation.teamFormat,
                  teamCityName: invitation.teamCityName,
                  message: invitation.message,
                }))}
                challengeInvitations={challengeInvitations.map((invitation) => ({
                  id: invitation.id,
                  challengeId: invitation.challengeId,
                  homeTeamName: invitation.homeTeamName,
                  homeTeamFormat: invitation.homeTeamFormat,
                  cityName: invitation.cityName,
                  windowStart: invitation.windowStart,
                  windowEnd: invitation.windowEnd,
                  message: invitation.message,
                }))}
                bookingNotifications={bookingNotifications}
              />
              <form action={signOut}>
                <button
                  type="submit"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <LogOut className="size-4" aria-hidden />
                </button>
              </form>

              <Link
                href="/perfil"
                aria-label="Editar perfil"
                title={`${profile.fullName} · Editar perfil`}
                className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-accent-soft text-xs font-bold text-accent transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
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
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
