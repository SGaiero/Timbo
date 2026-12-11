import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { InvitationsBell } from "@/components/layout/invitations-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentProfile } from "@/core/auth/session";
import { signOut } from "@/features/auth/actions";
import { listMyChallengeInvitations } from "@/features/matchmaking/data/queries";
import { listMyTeamInvitations, listMyTeams } from "@/features/teams/data/queries";

export async function TopBar() {
  const profile = await getCurrentProfile();
  const initial = profile?.fullName.trim().charAt(0).toUpperCase() || "T";

  const [teamInvitations, teams] = profile
    ? await Promise.all([listMyTeamInvitations(), listMyTeams()])
    : [[], []];
  const challengeInvitations = profile
    ? await listMyChallengeInvitations(
        teams.filter((team) => team.role === "captain").map((team) => team.id),
      )
    : [];

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
        <Link href="/inicio" className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-black text-accent-contrast">
            T
          </span>
          <span className="text-base font-semibold tracking-tight">Timbo</span>
        </Link>

        <div className="flex items-center gap-1.5">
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
                className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-accent-soft text-sm font-bold text-accent transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface"
            >
              <LogIn className="size-4" aria-hidden />
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
