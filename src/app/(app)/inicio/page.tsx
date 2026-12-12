import {
  ArrowRight,
  CalendarDays,
  MapPin,
  MessageCircle,
  Plus,
  Swords,
} from "lucide-react";
import Link from "next/link";
import { BookingStatusBadge, FormatBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentProfile, getSessionUser } from "@/core/auth/session";
import { env } from "@/core/config/env";
import { formatARS, formatDate, formatDateTime, formatTime } from "@/core/utils/format";
import { listMyBookings } from "@/features/bookings/data/queries";
import {
  listMyChallengeInvitations,
  listMyChallenges,
} from "@/features/matchmaking/data/queries";
import { listMyTeamInvitations, listMyTeams } from "@/features/teams/data/queries";
import { listActiveVenues } from "@/features/venues/data/queries";

export default async function HomePage() {
  const user = await getSessionUser();
  const [profile, venues, bookings, teams] = await Promise.all([
    user ? getCurrentProfile() : Promise.resolve(null),
    listActiveVenues(),
    user ? listMyBookings() : Promise.resolve([]),
    user ? listMyTeams() : Promise.resolve([]),
  ]);

  const captainTeams = teams.filter((team) => team.role === "captain");
  const [teamInvitations, challengeInvitations, myChallenges] = user
    ? await Promise.all([
        listMyTeamInvitations(),
        listMyChallengeInvitations(captainTeams.map((team) => team.id)),
        listMyChallenges(teams.map((team) => team.id)),
      ])
    : [[], [], []];
  const pendingInvitations =
    teamInvitations.length + challengeInvitations.length;

  const now = Date.now();
  const upcoming = bookings
    .filter(
      (booking) =>
        ["pending", "confirmed"].includes(booking.status) &&
        new Date(booking.startsAt).getTime() >= now,
    )
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const nextBooking = upcoming[0] ?? null;
  const nextChallenge = nextBooking
    ? myChallenges.find((challenge) => challenge.bookingId === nextBooking.id)
    : undefined;
  const challengeLive =
    nextChallenge &&
    ["open", "negotiating", "matched"].includes(nextChallenge.status);
  const shareText = nextBooking
    ? nextChallenge
      ? `Tengo partido en ${nextBooking.venueName} (${formatDateTime(nextBooking.startsAt)}). Entrá a ver el partido: ${env.siteUrl}/buscar-partido/${nextChallenge.id}`
      : `Tengo cancha en ${nextBooking.venueName} (${formatDateTime(nextBooking.startsAt)}). ¿Jugamos? ${env.siteUrl}/reservas/${nextBooking.id}`
    : "";
  const shareWhatsapp = nextBooking
    ? `https://wa.me/?text=${encodeURIComponent(shareText)}`
    : null;

  const firstName = profile?.fullName.trim().split(/\s+/)[0] ?? null;
  const hasSidebar =
    Boolean(user && teams.length > 0) || pendingInvitations > 0 || !user;

  return (
    <div className="space-y-6">
      {profile && !profile.cityId ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-accent/30 bg-accent-soft px-4 py-3">
          <p className="text-sm font-medium text-foreground">
            Elegí tu ciudad para ver canchas y rivales de tu zona.
          </p>
          <Link
            href="/onboarding"
            className="inline-flex h-8 shrink-0 items-center rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast"
          >
            Completar perfil
          </Link>
        </div>
      ) : null}

      {nextBooking ? (
        <section className="rounded-lg border border-line bg-surface p-4 md:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted">
                  Próximo turno · {formatDate(nextBooking.startsAt)}
                </span>
                <BookingStatusBadge status={nextBooking.status} />
                {nextChallenge ? (
                  <Badge
                    tone={nextChallenge.status === "matched" ? "success" : "warning"}
                  >
                    {nextChallenge.status === "matched"
                      ? "Rival confirmado"
                      : "Buscando rival"}
                  </Badge>
                ) : null}
              </div>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight tabular-nums">
                  {formatTime(nextBooking.startsAt)}–{formatTime(nextBooking.endsAt)}
                </h1>
                <p className="text-sm font-medium text-foreground-secondary">
                  {nextBooking.venueName} · {nextBooking.courtName}
                </p>
              </div>

              <p className="text-xs text-muted">
                {nextBooking.teamName ?? "Reserva personal"} ·{" "}
                {nextBooking.priceTotal > 0
                  ? formatARS(nextBooking.priceTotal)
                  : "Sin cargo"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {challengeLive && nextChallenge ? (
                <Link
                  href={`/buscar-partido/${nextChallenge.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  Ver partido
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              ) : nextBooking.teamId &&
                teams.some(
                  (team) =>
                    team.id === nextBooking.teamId && team.role === "captain",
                ) ? (
                <Link
                  href={`/buscar-partido?publicar=1&bookingId=${nextBooking.id}#publicar`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  <Swords className="size-3.5" aria-hidden />
                  Buscar rival
                </Link>
              ) : null}
              <Link
                href={`/reservas/${nextBooking.id}`}
                className="inline-flex h-9 items-center rounded-sm border border-line bg-surface-raised/60 px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong"
              >
                Detalle
              </Link>
              {shareWhatsapp ? (
                <a
                  href={shareWhatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-medium text-accent transition-colors hover:bg-accent-soft"
                >
                  <MessageCircle className="size-3.5" aria-hidden />
                  Compartir
                </a>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight md:text-2xl">
              {firstName ? `Hola, ${firstName}` : "Canchas y partidos"}
            </h1>
            <p className="text-sm text-muted">
              Elegí un complejo para reservar o buscá rival para tu equipo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/canchas"
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              <MapPin className="size-3.5" aria-hidden />
              Reservar cancha
            </Link>
            <Link
              href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-surface px-3.5 text-xs font-medium text-foreground transition-colors hover:border-line-strong"
            >
              <Swords className="size-3.5" aria-hidden />
              Buscar partido
            </Link>
          </div>
        </div>
      )}

      <div
        className={
          hasSidebar
            ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"
            : "space-y-6"
        }
      >
        <div className="min-w-0 space-y-6">
          {user && upcoming.length > 1 ? (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Tus próximos turnos
                </h2>
                <Link
                  href="/reservas"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Ver todos
                </Link>
              </div>
              <div className="overflow-hidden rounded-lg border border-line bg-surface">
                <ul className="divide-y divide-line">
                  {upcoming.slice(1, 5).map((booking) => (
                    <li key={booking.id}>
                      <Link
                        href={`/reservas/${booking.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-raised/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {booking.venueName} · {booking.courtName}
                          </p>
                          <p className="text-xs text-muted tabular-nums">
                            {formatDateTime(booking.startsAt)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-xs font-medium tabular-nums text-foreground-secondary">
                            {formatARS(booking.priceTotal)}
                          </span>
                          <BookingStatusBadge status={booking.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Complejos disponibles
              </h2>
              <Link
                href="/canchas"
                className="text-xs font-medium text-accent hover:underline"
              >
                Ver todos
              </Link>
            </div>
            {venues.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="No hay complejos publicados"
                description="Cuando un complejo se publique va a aparecer acá."
                action={
                  <Link
                    href={user ? "/panel" : "/login?next=/panel"}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-medium"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Sumar mi complejo
                  </Link>
                }
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-line bg-surface">
                <ul className="divide-y divide-line">
                  {venues.slice(0, 8).map((venue) => (
                    <li key={venue.id}>
                      <Link
                        href={`/canchas/${venue.slug}`}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-raised/40"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-soft text-xs font-bold text-accent">
                            {venue.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {venue.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {venue.address}
                              {venue.cityName ? ` · ${venue.cityName}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {venue.formats.slice(0, 2).map((f) => (
                            <FormatBadge key={f} format={f} />
                          ))}
                          {venue.minPrice !== null ? (
                            <span className="text-xs font-medium tabular-nums text-foreground-secondary">
                              {formatARS(venue.minPrice)}/h
                            </span>
                          ) : null}
                          <ArrowRight className="size-3.5 text-muted" aria-hidden />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {hasSidebar ? (
          <aside className="space-y-5">
            {pendingInvitations > 0 ? (
              <div className="rounded-lg border border-accent/30 bg-accent-soft p-4">
                <p className="text-sm font-semibold text-foreground">
                  {pendingInvitations} invitación
                  {pendingInvitations === 1 ? "" : "es"} pendiente
                  {pendingInvitations === 1 ? "" : "s"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {teamInvitations.length > 0 ? (
                    <Link
                      href="/equipos"
                      className="inline-flex h-8 items-center rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast"
                    >
                      Equipos ({teamInvitations.length})
                    </Link>
                  ) : null}
                  {challengeInvitations.length > 0 ? (
                    <Link
                      href="/buscar-partido"
                      className="inline-flex h-8 items-center rounded-sm border border-line bg-surface px-3 text-xs font-medium"
                    >
                      Partidos ({challengeInvitations.length})
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            {user && teams.length > 0 ? (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    Tus equipos
                  </h2>
                  <Link
                    href="/equipos"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Gestionar
                  </Link>
                </div>
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  <ul className="divide-y divide-line">
                    {teams.map((team) => (
                      <li key={team.id}>
                        <Link
                          href={`/equipos/${team.id}`}
                          className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm transition-colors hover:bg-surface-raised/40"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-accent-soft text-[11px] font-bold text-accent">
                              {team.name.charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate font-medium">
                              {team.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-muted">
                            {team.format.toUpperCase()}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}

            {!user ? (
              <div className="rounded-lg border border-line bg-surface p-4">
                <p className="text-sm font-semibold text-foreground">
                  ¿Primera vez en Timbo?
                </p>
                <p className="mt-1 text-xs text-muted">
                  Creá tu cuenta para reservar cancha y armar tu equipo.
                </p>
                <Link
                  href="/registro"
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
                >
                  Crear cuenta
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
