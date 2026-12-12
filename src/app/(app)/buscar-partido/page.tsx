import {
  Banknote,
  CalendarDays,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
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
import { CreateChallengeForm } from "@/features/matchmaking/components/create-challenge-form";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  listMyChallengeInvitations,
  listMyChallenges,
  listMyMatches,
  listOpenChallenges,
} from "@/features/matchmaking/data/queries";
import { listMyBookings } from "@/features/bookings/data/queries";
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
          description="Publicá tu desafío o postulate al de otro equipo de tu zona."
          action={
            <Link
              href="/login?next=/buscar-partido"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast"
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Matchmaking"
        title="Buscar partido"
        description="Elegí un desafío, postulate o publicá el tuyo. La cancha puede quedar a definir."
        action={
          captainTeams.length > 0 ? (
            <Link
              href="/buscar-partido?publicar=1#publicar"
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              <Plus className="size-4" aria-hidden />
              Publicar desafío
            </Link>
          ) : null
        }
      />

      <section id="publicar">
        {captainTeams.length > 0 ? (
          <details
            open={openCreate}
            className="group rounded-lg border border-line bg-surface shadow-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 md:px-5">
              <div>
                <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <Plus className="size-4 text-accent" aria-hidden />
                  Publicar un desafío
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Vinculá una reserva existente o publicá una franja tentativa.
                </p>
              </div>
              <span className="text-sm font-medium text-accent group-open:hidden">
                Abrir
              </span>
              <span className="hidden text-sm font-medium text-muted group-open:inline">
                Cerrar
              </span>
            </summary>
            <div className="border-t border-line p-4 md:p-5">
              <CreateChallengeForm
                teams={captainTeams.map((team) => ({
                  id: team.id,
                  name: team.name,
                  format: team.format,
                }))}
                cities={cities}
                bookings={bookableForChallenge}
                initialBookingId={params.bookingId ?? ""}
              />
            </div>
          </details>
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-surface px-4 py-5 text-sm text-muted">
            Para publicar un desafío tenés que ser capitán de un equipo.{" "}
            <Link href="/equipos" className="font-medium text-accent hover:underline">
              Crear equipo
            </Link>
          </div>
        )}
      </section>

      <form
        action="/buscar-partido"
        className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3 shadow-card md:flex-row md:items-center"
      >
        <span className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-muted">
          <SlidersHorizontal className="size-4" aria-hidden />
          Filtrar
        </span>
        <Select
          name="city"
          defaultValue={params.city ?? ""}
          aria-label="Filtrar por ciudad"
          className="md:w-52"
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
          className="md:w-44"
        />
        <Select
          name="format"
          defaultValue={formatParam ?? ""}
          aria-label="Filtrar por modalidad"
          className="md:w-40"
        >
          <option value="">Toda modalidad</option>
          {FORMATS.map((format) => (
            <option key={format} value={format}>
              Fútbol {format.toUpperCase().replace("F", "")}
            </option>
          ))}
        </Select>
        <div className="flex items-center gap-2 md:ml-auto">
          <button
            type="submit"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover md:flex-none"
          >
            <Search className="size-4" aria-hidden />
            Aplicar
          </button>
          {filtering ? (
            <Link
              href="/buscar-partido"
              className="inline-flex h-10 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Limpiar
            </Link>
          ) : null}
        </div>
      </form>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section id="desafios" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <Swords className="size-4 text-accent" aria-hidden />
                Desafíos públicos
              </h2>
              <span className="text-xs text-muted">
                {openChallenges.length} resultado
                {openChallenges.length === 1 ? "" : "s"}
              </span>
            </div>
            {openChallenges.length === 0 ? (
              <EmptyState
                icon={Swords}
                title={
                  filtering
                    ? "No hay desafíos con esos filtros"
                    : "No hay desafíos públicos"
                }
                description={
                  filtering
                    ? "Probá con otra ciudad, fecha o modalidad."
                    : "Publicá el tuyo o creá uno privado e invitá al rival desde la app."
                }
                action={
                  filtering ? (
                    <Link
                      href="/buscar-partido"
                      className="text-sm font-medium text-accent hover:underline"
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
                      <Card className="flex h-full flex-col transition-colors hover:border-line-strong">
                        <CardContent className="flex h-full flex-col gap-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-lg font-bold tracking-tight tabular-nums">
                                {formatTime(challenge.windowStart)}–
                                {formatTime(challenge.windowEnd)}
                              </p>
                              <p className="text-xs text-muted">
                                {formatDate(challenge.windowStart)}
                              </p>
                            </div>
                            <ChallengeStatusBadge status={challenge.status} />
                          </div>

                          <div className="space-y-1 text-sm">
                            <p className="flex items-center gap-1.5 font-semibold">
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
                            <p className="text-sm font-medium">
                              {challenge.teamName}
                            </p>
                            <FormatBadge format={challenge.teamFormat} />
                            {mine ? <Badge tone="accent">Tu desafío</Badge> : null}
                          </div>

                          <p className="flex items-center gap-1.5 text-xs text-muted">
                            <Banknote className="size-3.5 shrink-0" aria-hidden />
                            {challenge.splitCost
                              ? "Gastos compartidos"
                              : "Costo a cargo del local"}
                          </p>

                          {challenge.notes ? (
                            <p className="line-clamp-2 text-xs text-foreground-secondary">
                              {challenge.notes}
                            </p>
                          ) : null}

                          <Link
                            href={`/buscar-partido/${challenge.id}`}
                            className="mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                          >
                            {mine ? "Ver mi desafío" : "Postularme"}
                          </Link>
                        </CardContent>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {challengeInvitations.length > 0 ? (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <CalendarDays className="size-4 text-accent" aria-hidden />
                Invitaciones para jugar
              </h2>
              <ul className="space-y-2">
                {challengeInvitations.map((invitation) => (
                  <li key={invitation.id}>
                    <Card className="p-3">
                      <CardContent className="gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/buscar-partido/${invitation.challengeId}`}
                            className="text-sm font-semibold hover:underline"
                          >
                            {invitation.homeTeamName}
                          </Link>
                          <FormatBadge format={invitation.homeTeamFormat} />
                          {invitation.visibility === "private" ? (
                            <Badge tone="neutral">Privado</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">
                          {formatDate(invitation.windowStart)} ·{" "}
                          {formatTime(invitation.windowStart)} a{" "}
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
            <section className="space-y-3">
              <h2 className="text-base font-semibold tracking-tight">Mis desafíos</h2>
              <ul className="space-y-2">
                {myChallenges.map((challenge) => (
                  <li key={challenge.id}>
                    <Card className="p-3">
                      <CardContent className="gap-2">
                        <Link
                          href={`/buscar-partido/${challenge.id}`}
                          className="flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold">
                                {challenge.teamName}
                              </p>
                              <FormatBadge format={challenge.teamFormat} />
                              {challenge.visibility === "private" ? (
                                <Badge tone="neutral">Privado</Badge>
                              ) : null}
                            </div>
                            <ChallengeStatusBadge status={challenge.status} />
                          </div>
                          <p className="text-xs text-muted">
                            {formatDate(challenge.windowStart)} ·{" "}
                            {formatTime(challenge.windowStart)} a{" "}
                            {formatTime(challenge.windowEnd)}
                          </p>
                        </Link>

                        {challenge.visibility === "private" &&
                        (challenge.status === "open" ||
                          challenge.status === "negotiating") ? (
                          <Link
                            href={`/buscar-partido/${challenge.id}#invitar`}
                            className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-accent px-2.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                          >
                            <Swords className="size-3.5" aria-hidden />
                            Invitar rival
                          </Link>
                        ) : null}
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {matches.length > 0 ? (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <Trophy className="size-4 text-accent" aria-hidden />
                Mis partidos
              </h2>
              <ul className="space-y-2">
                {matches.map((match) => (
                  <li key={match.id}>
                    <Link href={`/partidos/${match.id}`} className="block">
                      <Card className="p-3 transition-colors hover:border-line-strong">
                        <CardContent className="gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold">
                              {match.homeTeamName} vs {match.awayTeamName}
                            </p>
                            <MatchStatusBadge status={match.status} />
                          </div>
                          <p className="text-xs text-muted">
                            {match.startsAt ? formatDate(match.startsAt) : "Sin fecha"}
                            {match.courtName
                              ? ` · ${match.venueName} · ${match.courtName}`
                              : ""}
                          </p>
                          {match.homeScore !== null ? (
                            <p className="text-xs font-medium text-foreground-secondary">
                              Resultado: {match.homeScore}–{match.awayScore}
                            </p>
                          ) : null}
                        </CardContent>
                      </Card>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
