import {
  ArrowRight,
  CalendarDays,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Swords,
  Users,
} from "lucide-react";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionUser, getCurrentProfile } from "@/core/auth/session";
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
      ? `Tengo partido en ${nextBooking.venueName} (${formatDateTime(nextBooking.startsAt)}). Entrá a ver el desafío: ${env.siteUrl}/buscar-partido/${nextChallenge.id}`
      : `Tengo cancha en ${nextBooking.venueName} (${formatDateTime(nextBooking.startsAt)}). ¿Jugamos? ${env.siteUrl}/reservas/${nextBooking.id}`
    : "";
  const shareWhatsapp = nextBooking
    ? `https://wa.me/?text=${encodeURIComponent(shareText)}`
    : null;

  return (
    <div className="space-y-6 md:space-y-8">
      {profile && !profile.cityId ? (
        <section className="flex items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-soft px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Terminá tu perfil</p>
            <p className="mt-0.5 text-xs text-muted">
              Elegí tu ciudad para ver canchas y rivales de tu zona.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex h-9 shrink-0 items-center rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast"
          >
            Completar
          </Link>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="relative overflow-hidden rounded-xl border border-line bg-surface p-5 shadow-card md:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-accent/15 blur-3xl"
          />
          {nextBooking ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">Próximo turno</Badge>
                <BookingStatusBadge status={nextBooking.status} />
                {nextChallenge ? (
                  <Badge
                    tone={nextChallenge.status === "matched" ? "success" : "warning"}
                  >
                    {nextChallenge.status === "matched"
                      ? "Rival confirmado"
                      : "Buscando rival"}
                  </Badge>
                ) : (
                  <Badge tone="neutral">Sin rival publicado</Badge>
                )}
              </div>
              <p className="mt-4 text-sm text-muted">
                {formatDate(nextBooking.startsAt)}
              </p>
              <h1 className="mt-1 font-display text-3xl font-black leading-tight tracking-tight tabular-nums md:text-4xl">
                {formatTime(nextBooking.startsAt)}–
                {formatTime(nextBooking.endsAt)}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium">
                <MapPin className="size-4 text-accent" aria-hidden />
                {nextBooking.venueName} · {nextBooking.courtName}
              </p>
              <p className="mt-1 text-sm text-muted">
                {nextBooking.teamName ?? "Reserva personal"} ·{" "}
                {nextBooking.priceTotal > 0
                  ? formatARS(nextBooking.priceTotal)
                  : "Sin cargo"}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {challengeLive && nextChallenge ? (
                  <Link
                    href={`/buscar-partido/${nextChallenge.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                  >
                    Ver desafío
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                ) : nextBooking.teamId && teams.some(
                    (team) =>
                      team.id === nextBooking.teamId && team.role === "captain",
                  ) ? (
                  <Link
                    href={`/buscar-partido?publicar=1&bookingId=${nextBooking.id}#publicar`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                  >
                    <Swords className="size-4" aria-hidden />
                    Buscar rival
                  </Link>
                ) : null}
                <Link
                  href={`/reservas/${nextBooking.id}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:bg-surface-raised"
                >
                  Ver reserva
                </Link>
                {shareWhatsapp ? (
                  <a
                    href={shareWhatsapp}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Compartir por WhatsApp"
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent-soft"
                  >
                    <MessageCircle className="size-4" aria-hidden />
                    WhatsApp
                  </a>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Badge tone="accent">Fútbol amateur · Argentina</Badge>
              <h1 className="mt-3 font-display text-3xl font-black leading-tight tracking-tight md:text-4xl">
                Tu próximo partido
                <br />
                empieza acá.
              </h1>
              <p className="mt-2 max-w-md text-sm text-muted md:text-base">
                Reservá cancha, armá tu equipo y encontrá rival. Sin llamadas, sin
                vueltas.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/canchas"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  <MapPin className="size-4" aria-hidden />
                  Reservar cancha
                </Link>
                <Link
                  href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
                >
                  <Swords className="size-4" aria-hidden />
                  Buscar partido
                </Link>
              </div>
            </>
          )}
        </section>

        <div className="space-y-4">
          <section aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3">
            <QuickAction
              href="/canchas"
              icon={CalendarDays}
              title="Reservar cancha"
              description="Disponibilidad real"
            />
            <QuickAction
              href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
              icon={Swords}
              title="Buscar partido"
              description="Desafíos abiertos"
            />
            <QuickAction
              href={user ? "/equipos" : "/login?next=/equipos"}
              icon={Users}
              title="Mi equipo"
              description="Plantel y dorsales"
            />
            <QuickAction
              href={user ? "/panel" : "/login?next=/panel"}
              icon={ShieldCheck}
              title="Mi complejo"
              description="Agenda y canchas"
            />
          </section>

          {pendingInvitations > 0 ? (
            <section className="rounded-lg border border-accent/40 bg-accent-soft px-4 py-3">
              <p className="text-sm font-semibold">
                Tenés {pendingInvitations} invitación
                {pendingInvitations === 1 ? "" : "es"} pendiente
                {pendingInvitations === 1 ? "" : "s"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {teamInvitations.length > 0 ? (
                  <Link
                    href="/equipos"
                    className="inline-flex h-9 items-center rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast"
                  >
                    Equipos ({teamInvitations.length})
                  </Link>
                ) : null}
                {challengeInvitations.length > 0 ? (
                  <Link
                    href="/buscar-partido"
                    className="inline-flex h-9 items-center rounded-md border border-line bg-surface px-3 text-xs font-semibold"
                  >
                    Partidos ({challengeInvitations.length})
                  </Link>
                ) : null}
              </div>
            </section>
          ) : null}

          {!user ? (
            <section className="rounded-lg border border-dashed border-line bg-accent-soft/60 p-4">
              <p className="text-sm font-semibold text-foreground">
                ¿Primera vez en Timbo?
              </p>
              <p className="mt-1 text-sm text-muted">
                Creá tu cuenta y empezá a reservar.
              </p>
              <Link
                href="/registro"
                className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
              >
                Crear cuenta
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </section>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {user ? (
            <section className="space-y-3">
              <SectionTitle
                title="Tus próximos turnos"
                href="/reservas"
                linkLabel="Ver todos"
              />
              {upcoming.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="Todavía no tenés turnos"
                  description="Elegí un complejo, mirá la disponibilidad y reservá en segundos."
                  action={
                    <Link
                      href="/canchas"
                      className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
                    >
                      Buscar cancha
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {upcoming.slice(0, 4).map((booking) => {
                    const challenge = myChallenges.find(
                      (item) => item.bookingId === booking.id,
                    );
                    return (
                      <Card key={booking.id} className="p-3">
                        <CardContent className="gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {booking.venueName} · {booking.courtName}
                              </p>
                              <p className="text-xs text-muted tabular-nums">
                                {formatDateTime(booking.startsAt)}
                              </p>
                            </div>
                            <BookingStatusBadge status={booking.status} />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-muted tabular-nums">
                              {formatARS(booking.priceTotal)}
                            </span>
                            <div className="flex items-center gap-2">
                              {challenge ? (
                                <Link
                                  href={`/buscar-partido/${challenge.id}`}
                                  className="text-xs font-medium text-accent hover:underline"
                                >
                                  Ver desafío
                                </Link>
                              ) : null}
                              <Link
                                href={`/reservas/${booking.id}`}
                                className="text-xs font-medium text-accent hover:underline"
                              >
                                Detalle
                              </Link>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          <section className="space-y-3">
            <SectionTitle title="Complejos" href="/canchas" linkLabel="Ver todos" />
            {venues.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="No hay complejos publicados"
                description="Cuando un complejo se publique va a aparecer acá."
                action={
                  <Link
                    href={user ? "/panel" : "/login?next=/panel"}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line px-4 text-sm font-semibold"
                  >
                    <Plus className="size-4" aria-hidden />
                    Sumar mi complejo
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {venues.slice(0, 6).map((venue) => (
                  <Link key={venue.id} href={`/canchas/${venue.slug}`} className="block">
                    <Card className="h-full p-4 transition-colors hover:bg-surface-raised">
                      <CardContent className="gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold">{venue.name}</p>
                          <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                        </div>
                        <p className="text-xs text-muted">{venue.address}</p>
                        {venue.cityName ? (
                          <p className="text-xs text-muted">{venue.cityName}</p>
                        ) : null}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {teams.length > 0 ? (
            <section className="space-y-3">
              <SectionTitle title="Tus equipos" href="/equipos" linkLabel="Gestionar" />
              <ul className="space-y-2">
                {teams.map((team) => (
                  <li key={team.id}>
                    <Link
                      href={`/equipos/${team.id}`}
                      className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-medium transition-colors hover:bg-surface-raised"
                    >
                      <span className="grid size-7 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                        {team.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{team.name}</span>
                      <span className="text-xs text-muted">
                        {team.format.toUpperCase()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <Card>
            <CardContent className="gap-2">
              <p className="text-sm font-semibold">Actividad reciente</p>
              <p className="text-xs text-muted">
                {upcoming.length} turno{upcoming.length === 1 ? "" : "s"} próximo
                {upcoming.length === 1 ? "" : "s"} · {teams.length} equipo
                {teams.length === 1 ? "" : "s"} ·{" "}
                {pendingInvitations} invitación
                {pendingInvitations === 1 ? "" : "es"} pendiente
                {pendingInvitations === 1 ? "" : "s"}.
              </p>
              <Link
                href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Buscar partido
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: typeof MapPin;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-3 transition-colors hover:bg-surface-raised md:p-4"
    >
      <span className="grid size-8 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted">{description}</span>
    </Link>
  );
}

function SectionTitle({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <Link href={href} className="text-sm font-medium text-accent hover:underline">
        {linkLabel}
      </Link>
    </div>
  );
}
