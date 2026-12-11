import {
  ArrowRight,
  CalendarDays,
  MapPin,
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
import { formatARS, formatDateTime } from "@/core/utils/format";
import { listMyBookings } from "@/features/bookings/data/queries";
import { listMyChallengeInvitations } from "@/features/matchmaking/data/queries";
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
  const [teamInvitations, challengeInvitations] = user
    ? await Promise.all([
        listMyTeamInvitations(),
        listMyChallengeInvitations(captainTeams.map((team) => team.id)),
      ])
    : [[], []];
  const pendingInvitations =
    teamInvitations.length + challengeInvitations.length;

  const now = Date.now();
  const upcoming = bookings
    .filter(
      (booking) =>
        ["pending", "confirmed"].includes(booking.status) &&
        new Date(booking.startsAt).getTime() >= now,
    )
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 2);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-xl border border-line bg-surface p-5 shadow-card">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-accent/20 blur-3xl"
        />
        <Badge tone="accent">Fútbol amateur · Argentina</Badge>
        <h1 className="mt-3 font-display text-3xl font-black leading-tight tracking-tight">
          Tu próximo partido
          <br />
          empieza acá.
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Reservá cancha, armá tu equipo y encontrá rival. Sin llamadas, sin
          vueltas.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link
            href="/canchas"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            <MapPin className="size-4" aria-hidden />
            Buscar cancha
          </Link>
          <Link
            href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-line bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
          >
            <Swords className="size-4" aria-hidden />
            Buscar rival
          </Link>
        </div>
      </section>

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

      <section aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3">
        <QuickAction
          href="/canchas"
          icon={CalendarDays}
          title="Reservar"
          description="Canchas cerca"
        />
        <QuickAction
          href={user ? "/equipos" : "/login?next=/equipos"}
          icon={Users}
          title="Mi equipo"
          description="Invitá jugadores"
        />
        <QuickAction
          href={user ? "/buscar-partido" : "/login?next=/buscar-partido"}
          icon={Swords}
          title="Desafiar"
          description="Encontrá rival"
        />
        <QuickAction
          href={user ? "/panel" : "/login?next=/panel"}
          icon={ShieldCheck}
          title="Mi complejo"
          description="Agenda y canchas"
        />
      </section>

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
            <div className="space-y-2">
              {upcoming.map((booking) => (
                <Card key={booking.id} className="p-3">
                  <CardContent className="flex flex-row items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold">
                        {booking.venueName} · {booking.courtName}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDateTime(booking.startsAt)} ·{" "}
                        {formatARS(booking.priceTotal)}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-lg border border-dashed border-line bg-accent-soft/60 p-5">
          <p className="text-sm font-semibold text-foreground">
            ¿Primera vez en Timbo?
          </p>
          <p className="mt-1 text-sm text-muted">
            Creá tu cuenta con email o Google y empezá a reservar.
          </p>
          <Link
            href="/registro"
            className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
          >
            Crear cuenta
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      )}

      {teams.length > 0 ? (
        <section className="space-y-3">
          <SectionTitle title="Tus equipos" href="/equipos" linkLabel="Gestionar" />
          <div className="flex flex-wrap gap-2">
            {teams.map((team) => (
              <Link
                key={team.id}
                href={`/equipos/${team.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-raised"
              >
                <span className="grid size-6 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                  {team.name.charAt(0).toUpperCase()}
                </span>
                {team.name}
                <span className="text-xs text-muted">{team.format.toUpperCase()}</span>
              </Link>
            ))}
          </div>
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
          <div className="space-y-2">
            {venues.slice(0, 3).map((venue) => (
              <Link key={venue.id} href={`/canchas/${venue.slug}`} className="block">
                <Card className="p-3 transition-colors hover:bg-surface-raised">
                  <CardContent className="flex flex-row items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold">{venue.name}</p>
                      <p className="truncate text-xs text-muted">
                        {venue.address}
                        {venue.cityName ? ` · ${venue.cityName}` : ""}
                      </p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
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
      className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 transition-colors hover:bg-surface-raised"
    >
      <span className="grid size-9 place-items-center rounded-full bg-accent-soft text-accent">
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
