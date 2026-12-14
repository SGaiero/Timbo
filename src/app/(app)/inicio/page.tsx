import {
  ArrowRight,
  ChevronRight,
  MapPin,
  MessageCircle,
  Plus,
  Swords,
} from "lucide-react";
import Link from "next/link";
import {
  ApplicationStatusBadge,
  BookingStatusBadge,
  FormatBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentProfile, getSessionUser } from "@/core/auth/session";
import { env } from "@/core/config/env";
import { formatARS, formatDate, formatDateTime, formatTime } from "@/core/utils/format";
import { listMyBookings } from "@/features/bookings/data/queries";
import {
  listMyAppliedChallenges,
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
  const [
    teamInvitations,
    challengeInvitations,
    myChallenges,
    appliedChallenges,
  ] = user
    ? await Promise.all([
        listMyTeamInvitations(),
        listMyChallengeInvitations(captainTeams.map((team) => team.id)),
        listMyChallenges(teams.map((team) => team.id)),
        listMyAppliedChallenges(teams.map((team) => team.id)),
      ])
    : [[], [], [], []];
  const pendingInvitations =
    teamInvitations.length + challengeInvitations.length;

  const now = Date.now();
  const activeApplications = appliedChallenges.filter(
    (item) =>
      ["pending", "accepted"].includes(item.applicationStatus) &&
      new Date(item.windowEnd).getTime() >= now,
  );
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `Hola, ${firstName}` : "Inicio"}
        description="Tu resumen de turnos, complejos disponibles y equipos."
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/canchas"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              Reservar cancha
            </Link>
            <Link
              href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              Buscar partido
            </Link>
          </div>
        }
      />

      {profile && !profile.cityId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs">
          <span className="font-medium text-foreground">
            Elegí tu ciudad para ver canchas y rivales de tu zona.
          </span>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
          >
            Completar perfil
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}

      {pendingInvitations > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-xs">
          <span className="text-foreground-secondary">
            Tenés <strong className="text-foreground">{pendingInvitations}</strong>{" "}
            invitación{pendingInvitations === 1 ? "" : "es"} pendiente
            {pendingInvitations === 1 ? "" : "s"}.
          </span>
          <div className="flex items-center gap-2">
            {teamInvitations.length > 0 ? (
              <Link
                href="/equipos"
                className="font-medium text-accent hover:underline"
              >
                Equipos ({teamInvitations.length})
              </Link>
            ) : null}
            {challengeInvitations.length > 0 ? (
              <Link
                href="/buscar-partido"
                className="font-medium text-accent hover:underline"
              >
                Partidos ({challengeInvitations.length})
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {nextBooking ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Próximo turno · {formatDate(nextBooking.startsAt)}
            </span>
            <div className="flex items-center gap-1.5">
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
          </div>

          <div className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-base font-semibold tabular-nums text-foreground">
                  {formatTime(nextBooking.startsAt)}–{formatTime(nextBooking.endsAt)}
                </span>
                <span className="text-[13px] font-medium text-foreground-secondary">
                  {nextBooking.venueName} · {nextBooking.courtName}
                </span>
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
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-accent px-2.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                >
                  Ver partido
                </Link>
              ) : nextBooking.teamId &&
                teams.some(
                  (team) =>
                    team.id === nextBooking.teamId && team.role === "captain",
                ) ? (
                <Link
                  href={`/buscar-partido?publicar=1&bookingId=${nextBooking.id}#publicar`}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-accent px-2.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                >
                  <Swords className="size-3" aria-hidden />
                  Buscar rival
                </Link>
              ) : null}
              <Link
                href={`/reservas/${nextBooking.id}`}
                className="inline-flex h-7 items-center rounded-md border border-line px-2.5 text-xs font-medium text-foreground hover:border-line-strong hover:bg-surface-raised"
              >
                Detalle
              </Link>
              {shareWhatsapp ? (
                <a
                  href={shareWhatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-muted hover:text-foreground"
                >
                  <MessageCircle className="size-3" aria-hidden />
                  Compartir
                </a>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {user && upcoming.length > 1 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Próximos turnos ({upcoming.length - 1})
            </span>
            <Link
              href="/reservas"
              className="text-xs font-medium text-muted transition-colors hover:text-foreground"
            >
              Ver todos
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {upcoming.slice(1, 5).map((booking) => (
              <li key={booking.id}>
                <Link
                  href={`/reservas/${booking.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {booking.venueName}
                    </span>
                    <span className="hidden truncate text-xs text-muted sm:inline">
                      {booking.courtName}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-xs tabular-nums text-muted">
                      {formatDateTime(booking.startsAt)}
                    </span>
                    <span className="hidden text-xs font-medium tabular-nums text-foreground-secondary sm:inline">
                      {formatARS(booking.priceTotal)}
                    </span>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {user && activeApplications.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Partidos a los que te postulaste ({activeApplications.length})
            </span>
            <Link
              href="/buscar-partido"
              className="text-xs font-medium text-muted transition-colors hover:text-foreground"
            >
              Ver todos
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {activeApplications.slice(0, 5).map((item) => {
              const venueLabel = item.bookingVenueName
                ? `${item.bookingVenueName}${
                    item.bookingCourtName ? ` · ${item.bookingCourtName}` : ""
                  }`
                : item.cityName;

              return (
                <li key={item.applicationId}>
                  <Link
                    href={`/buscar-partido/${item.challengeId}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                      <span className="truncate text-[13px] font-medium text-foreground">
                        {item.homeTeamName}
                      </span>
                      <FormatBadge format={item.homeTeamFormat} />
                      <span className="hidden truncate text-xs text-muted sm:inline">
                        {venueLabel ? `${venueLabel} · ` : ""}Con{" "}
                        {item.applicantTeamName}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="text-xs tabular-nums text-muted">
                        {formatDate(item.windowStart)} ·{" "}
                        {formatTime(item.windowStart)}
                      </span>
                      <ApplicationStatusBadge status={item.applicationStatus} />
                      <ChevronRight className="size-3.5 text-muted" aria-hidden />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Complejos disponibles ({venues.length})
          </span>
          <Link
            href="/canchas"
            className="text-xs font-medium text-muted transition-colors hover:text-foreground"
          >
            Ver todos
          </Link>
        </div>
        {venues.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={MapPin}
              title="No hay complejos publicados"
              description="Cuando un complejo se publique va a aparecer acá."
              action={
                <Link
                  href={user ? "/panel" : "/login?next=/panel"}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-3 text-xs font-medium"
                >
                  <Plus className="size-3.5" aria-hidden />
                  Sumar mi complejo
                </Link>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {venues.slice(0, 8).map((venue) => (
              <li key={venue.id}>
                <Link
                  href={`/canchas/${venue.slug}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {venue.name}
                    </span>
                    <span className="hidden truncate text-xs text-muted sm:inline">
                      {venue.address}
                      {venue.cityName ? ` · ${venue.cityName}` : ""}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="hidden items-center gap-1 sm:flex">
                      {venue.formats.slice(0, 2).map((f) => (
                        <FormatBadge key={f} format={f} />
                      ))}
                    </div>
                    {venue.minPrice !== null ? (
                      <span className="text-xs font-medium tabular-nums text-foreground-secondary">
                        {formatARS(venue.minPrice)}/h
                      </span>
                    ) : null}
                    <ChevronRight className="size-3.5 text-muted" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {user && teams.length > 0 ? (
        <section className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Tus equipos ({teams.length})
            </span>
            <Link
              href="/equipos"
              className="text-xs font-medium text-muted transition-colors hover:text-foreground"
            >
              Gestionar
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/equipos/${team.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {team.name}
                    </span>
                    <span className="text-xs text-muted">{team.cityName}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <FormatBadge format={team.format} />
                    <ChevronRight className="size-3.5 text-muted" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
