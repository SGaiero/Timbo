import { LogIn, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { InvitationsBell } from "@/components/layout/invitations-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentProfile } from "@/core/auth/session";
import { signOut } from "@/features/auth/actions";
import { listFriendRequests } from "@/features/friends/data/queries";
import { listMyChallengeInvitations } from "@/features/matchmaking/data/queries";
import { listUnreadBookingNotifications } from "@/features/notifications/queries";
import { listMyTeamInvitations, listMyTeams } from "@/features/teams/data/queries";

export async function TopBar() {
  const profile = await getCurrentProfile();
  const initial = profile?.fullName.trim().charAt(0).toUpperCase() || "T";

  const [teamInvitations, teams, bookingNotifications, friendRequests] = profile
    ? await Promise.all([
        listMyTeamInvitations(),
        listMyTeams(),
        listUnreadBookingNotifications(),
        listFriendRequests(),
      ])
    : [[], [], [], []];
  const incomingFriendRequests = friendRequests
    .filter((req) => req.direction === "incoming")
    .map((req) => ({
      friendshipId: req.friendshipId,
      fullName: req.fullName,
      cityName: req.cityName,
    }));
  const challengeInvitations = profile
    ? await listMyChallengeInvitations(
        teams.filter((team) => team.role === "captain").map((team) => team.id),
      )
    : [];

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/85 pt-safe backdrop-blur-md">
      <div className="flex h-13 w-full items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/inicio" className="flex shrink-0 items-center md:hidden">
          <BrandLogo />
        </Link>

        <div className="hidden items-center gap-2 text-xs text-muted md:flex">
          <span>Fútbol amateur</span>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            href="/canchas"
            className="hidden h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised sm:inline-flex"
          >
            <Plus className="size-3.5 text-accent" aria-hidden />
            Reservar
          </Link>

          <div className="md:hidden">
            <ThemeToggle />
          </div>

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
                friendRequests={incomingFriendRequests}
              />

              <form action={signOut} className="md:hidden">
                <button
                  type="submit"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  <LogOut className="size-4" aria-hidden />
                </button>
              </form>

              <Link
                href="/perfil"
                aria-label="Editar perfil"
                title={`${profile.fullName} · Editar perfil`}
                className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-accent-soft text-sm font-bold text-accent md:hidden"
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
          ) : (
            <Link
              href="/login"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-foreground md:hidden"
            >
              <LogIn className="size-3.5" aria-hidden />
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
