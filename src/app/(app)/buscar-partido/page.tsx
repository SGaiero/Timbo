import {
  Banknote,
  CalendarDays,
  MapPin,
  Search,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ChallengeStatusBadge,
  FormatBadge,
  MatchStatusBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { getSessionUser } from "@/core/auth/session";
import { formatDate, formatTime } from "@/core/utils/format";
import { listMyBookings } from "@/features/bookings/data/queries";
import { CreateChallengeDrawer } from "@/features/matchmaking/components/create-challenge-drawer";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  listMyChallengeInvitations,
  listMyChallenges,
  listMyMatches,
  listOpenChallenges,
} from "@/features/matchmaking/data/queries";
import { listCities } from "@/features/profile/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Buscar partido" };

const FORMATS = ["f5", "f7", "f8", "f11"] as const;

export default async function MatchmakingPage({
  searchParams,
}: {
  searchParams: Promise<{
    city?: string;
    date?: string;
    format?: string;
    publicar?: string;
    bookingId?: string;
  }>;
}) {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div>
        <PageHeader title="Buscar partido" />
        <EmptyState
          icon={Swords}
          title="Entrá para buscar rival"
          description="Publicá tu partido o postulate al de otro equipo de tu zona."
          action={
            <Link
              href="/login?next=/buscar-partido"
              className="inline-flex h-9 items-center rounded-sm bg-accent px-4 text-xs font-semibold text-accent-contrast"
            >
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const params = await searchParams;
  const cityId = params.city ? Number(params.city) : undefined;
  const dateParam =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : undefined;
  const formatParam = FORMATS.find((format) => format === params.format);
  const filtering = Boolean(cityId || dateParam || formatParam);
  const openCreate =
    params.publicar === "1" || Boolean(params.bookingId) || false;

  const [teams, cities, bookings] = await Promise.all([
    listMyTeams(),
    listCities(),
    listMyBookings(),
  ]);
  const captainTeams = teams.filter((team) => team.role === "captain");
  const captainTeamIds = new Set(captainTeams.map((team) => team.id));
  const [openChallenges, myChallenges, matches, challengeInvitations] =
    await Promise.all([
      listOpenChallenges({
        ...(cityId !== undefined && Number.isFinite(cityId) ? { cityId } : {}),
        ...(dateParam ? { date: dateParam } : {}),
        ...(formatParam ? { format: formatParam } : {}),
      }),
      listMyChallenges(teams.map((team) => team.id)),
      listMyMatches(),
      listMyChallengeInvitations(captainTeams.map((team) => team.id)),
    ]);

  const now = Date.now();
  const bookableForChallenge = bookings
    .filter(
      (booking) =>
        booking.teamId &&
        captainTeamIds.has(booking.teamId) &&
        ["pending", "confirmed"].includes(booking.status) &&
        new Date(booking.startsAt).getTime() > now,
    )
    .map((booking) => ({
      id: booking.id,
      teamId: booking.teamId!,
      teamName: booking.teamName ?? "Equipo",
      courtName: booking.courtName,
      venueName: booking.venueName,
      venueCityId: booking.venueCityId,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
    }));

  const hasSidebar =
    challengeInvitations.length > 0 ||
    myChallenges.length > 0 ||
    matches.length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Buscar partido"
        action={
          captainTeams.length > 0 ? (
            <CreateChallengeDrawer
              teams={captainTeams.map((team) => ({
                id: team.id,
                name: team.name,
                format: team.format,
              }))}
              cities={cities}
              bookings={bookableForChallenge}
              initialBookingId={params.bookingId ?? ""}
              defaultOpen={openCreate}
            />
          ) : (
            <Link
              href="/equipos"
              className="inline-flex h-8 items-center rounded-sm border border-line px-3 text-xs font-medium text-muted hover:text-foreground"
            >
              Crear equipo para publicar
            </Link>
          )
        }
      />

      <form
        action="/buscar-partido"
        className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-2.5 sm:flex-row sm:items-center"
      >
        <Select
          name="city"
          defaultValue={params.city ?? ""}
          aria-label="Filtrar por ciudad"
          className="sm:w-52"
        >
          <option value="">Todas las ciudades</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.label}
            </option>
          ))}
        </Select>
        <Input
          name="date"
          type="date"
          defaultValue={dateParam ?? ""}
          aria-label="Filtrar por fecha"
          className="sm:w-44"
        />
        <Select
          name="format"
          defaultValue={formatParam ?? ""}
          aria-label="Filtrar por modalidad"
          className="sm:w-40"
        >
          <option value="">Toda modalidad</option>
          {FORMATS.map((format) => (
            <option key={format} value={format}>
              Fútbol {format.toUpperCase().replace("F", "")}
            </option>
          ))}
        </Select>
        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            type="submit"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-sm bg-accent px-4 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover sm:flex-none"
          >
            <Search className="size-3.5" aria-hidden />
            Filtrar
          </button>
          {filtering ? (
            <Link
              href="/buscar-partido"
              className="inline-flex h-10 items-center gap-1 rounded-sm px-2 text-xs font-medium text-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Limpiar
            </Link>
          ) : null}
        </div>
      </form>

      <div
        className={
          hasSidebar
            ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
            : "space-y-4"
        }
      >
        <section id="desafios" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Partidos públicos
            </h2>
            <span className="text-xs text-muted">
              {openChallenges.length} disponible
              {openChallenges.length === 1 ? "" : "s"}
            </span>
          </div>

          {openChallenges.length === 0 ? (
            <EmptyState
              icon={Swords}
              title={
                filtering
                  ? "No hay partidos con esos filtros"
                  : "No hay partidos públicos"
              }
              description={
                filtering
                  ? "Probá con otra ciudad, fecha o modalidad."
                  : "Publicá el tuyo o creá uno privado desde el botón superior."
              }
              action={
                filtering ? (
                  <Link
                    href="/buscar-partido"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Ver todos
                  </Link>
                ) : null
              }
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {openChallenges.map((challenge) => {
                const mine = teams.some((team) => team.id === challenge.teamId);
                return (
                  <li key={challenge.id}>
                    <Card className="flex h-full flex-col gap-3 transition-colors hover:border-line-strong">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-bold tracking-tight tabular-nums">
                            {formatTime(challenge.windowStart)}–
                            {formatTime(challenge.windowEnd)}
                          </p>
                          <p className="text-xs text-muted">
                            {formatDate(challenge.windowStart)}
                          </p>
                        </div>
                        <ChallengeStatusBadge status={challenge.status} />
                      </div>

                      <div className="space-y-1">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <MapPin className="size-3.5 shrink-0 text-accent" aria-hidden />
                          {challenge.bookingVenueName
                            ? `${challenge.bookingVenueName}${
                                challenge.bookingCourtName
                                  ? ` · ${challenge.bookingCourtName}`
                                  : ""
                              }`
                            : "Cancha a definir"}
                        </p>
                        <p className="text-xs text-muted">{challenge.cityName}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-foreground-secondary">
                          {challenge.teamName}
                        </span>
                        <FormatBadge format={challenge.teamFormat} />
                        {mine ? <Badge tone="accent">Tu partido</Badge> : null}
                      </div>

                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Banknote className="size-3.5 shrink-0" aria-hidden />
                        {challenge.splitCost
                          ? "Gastos compartidos"
                          : "Costo a cargo del local"}
                      </p>

                      {challenge.notes ? (
                        <p className="line-clamp-2 text-xs text-muted">
                          {challenge.notes}
                        </p>
                      ) : null}

                      <Link
                        href={`/buscar-partido/${challenge.id}`}
                        className="mt-auto inline-flex h-8 items-center justify-center rounded-sm bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                      >
                        {mine ? "Ver mi partido" : "Postularme"}
                      </Link>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {hasSidebar ? (
          <aside className="space-y-5">
            {challengeInvitations.length > 0 ? (
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <CalendarDays className="size-4 text-accent" aria-hidden />
                  Invitaciones
                </h2>
                <ul className="space-y-2">
                  {challengeInvitations.map((invitation) => (
                    <li key={invitation.id}>
                      <Card className="p-3.5">
                        <CardContent className="gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/buscar-partido/${invitation.challengeId}`}
                              className="text-sm font-semibold hover:underline"
                            >
                              {invitation.homeTeamName}
                            </Link>
                            <FormatBadge format={invitation.homeTeamFormat} />
                          </div>
                          <p className="text-xs text-muted">
                            {formatDate(invitation.windowStart)} ·{" "}
                            {formatTime(invitation.windowStart)}–
                            {formatTime(invitation.windowEnd)} · {invitation.cityName}
                          </p>
                          {invitation.message ? (
                            <p className="text-xs italic text-foreground-secondary">
                              “{invitation.message}”
                            </p>
                          ) : null}
                          <RespondChallengeInvitationButtons
                            invitationId={invitation.id}
                          />
                        </CardContent>
                      </Card>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {myChallenges.length > 0 ? (
              <section className="space-y-2.5">
                <h2 className="text-sm font-semibold text-foreground">
                  Partidos publicados
                </h2>
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  <ul className="divide-y divide-line">
                    {myChallenges.map((challenge) => (
                      <li key={challenge.id} className="p-3.5">
                        <Link
                          href={`/buscar-partido/${challenge.id}`}
                          className="flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {challenge.teamName}
                            </span>
                            <ChallengeStatusBadge status={challenge.status} />
                          </div>
                          <p className="text-xs text-muted">
                            {formatDate(challenge.windowStart)} ·{" "}
                            {formatTime(challenge.windowStart)}–
                            {formatTime(challenge.windowEnd)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}

            {matches.length > 0 ? (
              <section className="space-y-2.5">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Trophy className="size-4 text-accent" aria-hidden />
                  Mis partidos
                </h2>
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  <ul className="divide-y divide-line">
                    {matches.map((match) => (
                      <li key={match.id}>
                        <Link
                          href={`/partidos/${match.id}`}
                          className="block p-3.5 transition-colors hover:bg-surface-raised/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium">
                              {match.homeTeamName} vs {match.awayTeamName}
                            </p>
                            <MatchStatusBadge status={match.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {match.startsAt ? formatDate(match.startsAt) : "Sin fecha"}
                            {match.courtName
                              ? ` · ${match.venueName} · ${match.courtName}`
                              : ""}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
