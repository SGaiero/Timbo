import { ChevronRight, Search, Swords, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ApplicationStatusBadge,
  ChallengeStatusBadge,
  FormatBadge,
  MatchStatusBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { DateFilterInput } from "@/components/ui/date-filter-input";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { listMyBookings } from "@/features/bookings/data/queries";
import { CreateChallengeDrawer } from "@/features/matchmaking/components/create-challenge-drawer";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  listMyAppliedChallenges,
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
              className="inline-flex h-8 items-center rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-contrast"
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
  const [
    openChallenges,
    myChallenges,
    appliedChallenges,
    matches,
    challengeInvitations,
  ] = await Promise.all([
    listOpenChallenges({
      ...(cityId !== undefined && Number.isFinite(cityId) ? { cityId } : {}),
      ...(dateParam ? { date: dateParam } : {}),
      ...(formatParam ? { format: formatParam } : {}),
    }),
    listMyChallenges(teams.map((team) => team.id)),
    listMyAppliedChallenges(teams.map((team) => team.id)),
    listMyMatches(),
    listMyChallengeInvitations(captainTeams.map((team) => team.id)),
  ]);
  const appliedChallengeIds = new Set(
    appliedChallenges.map((item) => item.challengeId),
  );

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
    appliedChallenges.length > 0 ||
    myChallenges.length > 0 ||
    matches.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buscar partido"
        description="Publicá un partido abierto o postulate para enfrentar a otro equipo."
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
              className="inline-flex h-8 items-center rounded-md border border-line bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-surface-raised"
            >
              Crear equipo para publicar
            </Link>
          )
        }
      />

      <form
        action="/buscar-partido"
        className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-2 sm:flex-row sm:items-center"
      >
        <Select
          name="city"
          defaultValue={params.city ?? ""}
          aria-label="Filtrar por ciudad"
          className="h-8 text-xs sm:w-48"
        >
          <option value="">Todas las ciudades</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.label}
            </option>
          ))}
        </Select>
        <DateFilterInput
          name="date"
          defaultValue={dateParam ?? ""}
          placeholder="Fecha"
          ariaLabel="Filtrar por fecha"
          className="sm:w-40"
        />
        <Select
          name="format"
          defaultValue={formatParam ?? ""}
          aria-label="Filtrar por modalidad"
          className="h-8 text-xs sm:w-36"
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
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover sm:flex-none"
          >
            <Search className="size-3.5" aria-hidden />
            Filtrar
          </button>
          {filtering ? (
            <Link
              href="/buscar-partido"
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted hover:text-foreground"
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
            ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
            : "space-y-4"
        }
      >
        <section
          id="desafios"
          className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface"
        >
          <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Partidos públicos ({openChallenges.length})
            </span>
          </div>

          {openChallenges.length === 0 ? (
            <div className="p-6">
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
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {openChallenges.map((challenge) => {
                const mine = teams.some((team) => team.id === challenge.teamId);
                const applied = appliedChallengeIds.has(challenge.id);
                const isHalfPaid =
                  challenge.splitCost &&
                  challenge.bookingPaymentStatus === "partial" &&
                  challenge.bookingMpConnected &&
                  (challenge.bookingPriceTotal ?? 0) > 0;
                const halfAmount = isHalfPaid
                  ? Math.round(((challenge.bookingPriceTotal ?? 0) / 2) * 100) / 100
                  : null;
                const venueLabel = challenge.bookingVenueName
                  ? `${challenge.bookingVenueName}${
                      challenge.bookingCourtName
                        ? ` · ${challenge.bookingCourtName}`
                        : ""
                    }`
                  : "Cancha a definir";

                return (
                  <li key={challenge.id}>
                    <Link
                      href={`/buscar-partido/${challenge.id}`}
                      className="flex flex-col gap-2 px-3.5 py-3 transition-colors hover:bg-surface-raised/60 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium text-foreground">
                            {challenge.teamName}
                          </span>
                          <FormatBadge format={challenge.teamFormat} />
                          {isHalfPaid ? (
                            <Badge tone="info">50% pago</Badge>
                          ) : (
                            <ChallengeStatusBadge status={challenge.status} />
                          )}
                          {mine ? <Badge tone="accent">Tu partido</Badge> : null}
                          {!mine && applied ? (
                            <Badge tone="info">Postulado</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">
                          <span className="tabular-nums">
                            {formatDate(challenge.windowStart)} ·{" "}
                            {formatTime(challenge.windowStart)}–
                            {formatTime(challenge.windowEnd)}
                          </span>
                          {" · "}
                          {venueLabel} · {challenge.cityName}
                        </p>
                        {challenge.notes ? (
                          <p className="text-[11px] text-muted">{challenge.notes}</p>
                        ) : !isHalfPaid ? (
                          <p className="text-[11px] text-muted">
                            {challenge.splitCost
                              ? "Gastos compartidos"
                              : "Costo a cargo del local"}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={
                            mine || applied
                              ? "inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-medium text-foreground"
                              : "inline-flex h-7 items-center gap-1 rounded-md bg-accent px-2.5 text-xs font-semibold text-accent-contrast"
                          }
                        >
                          {mine
                            ? "Ver mi partido"
                            : applied
                              ? "Ver postulación"
                              : halfAmount !== null
                                ? `Jugar · ${formatARS(halfAmount)}`
                                : "Postularme"}
                          <ChevronRight className="size-3" aria-hidden />
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {hasSidebar ? (
          <aside className="space-y-4">
            {challengeInvitations.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Invitaciones ({challengeInvitations.length})
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {challengeInvitations.map((invitation) => (
                    <li key={invitation.id} className="space-y-2 px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/buscar-partido/${invitation.challengeId}`}
                          className="text-[13px] font-medium text-foreground hover:text-accent"
                        >
                          {invitation.homeTeamName}
                        </Link>
                        <FormatBadge format={invitation.homeTeamFormat} />
                      </div>
                      <p className="text-xs tabular-nums text-muted">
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
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {appliedChallenges.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Mis postulaciones ({appliedChallenges.length})
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {appliedChallenges.map((item) => {
                    const venueLabel = item.bookingVenueName
                      ? `${item.bookingVenueName}${
                          item.bookingCourtName ? ` · ${item.bookingCourtName}` : ""
                        }`
                      : item.cityName;

                    return (
                      <li key={item.applicationId}>
                        <Link
                          href={`/buscar-partido/${item.challengeId}`}
                          className="flex flex-col gap-1 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-[13px] font-medium text-foreground">
                                {item.homeTeamName}
                              </span>
                              <FormatBadge format={item.homeTeamFormat} />
                            </div>
                            <ApplicationStatusBadge status={item.applicationStatus} />
                          </div>
                          <p className="text-xs tabular-nums text-muted">
                            {formatDate(item.windowStart)} ·{" "}
                            {formatTime(item.windowStart)}–
                            {formatTime(item.windowEnd)}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {venueLabel ? `${venueLabel} · ` : ""}Con{" "}
                            {item.applicantTeamName}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            {myChallenges.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Partidos publicados ({myChallenges.length})
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {myChallenges.map((challenge) => (
                    <li key={challenge.id}>
                      <Link
                        href={`/buscar-partido/${challenge.id}`}
                        className="flex flex-col gap-1 px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-foreground">
                            {challenge.teamName}
                          </span>
                          <ChallengeStatusBadge status={challenge.status} />
                        </div>
                        <p className="text-xs tabular-nums text-muted">
                          {formatDate(challenge.windowStart)} ·{" "}
                          {formatTime(challenge.windowStart)}–
                          {formatTime(challenge.windowEnd)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {matches.length > 0 ? (
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Mis partidos ({matches.length})
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {matches.map((match) => (
                    <li key={match.id}>
                      <Link
                        href={`/partidos/${match.id}`}
                        className="block px-3.5 py-2.5 transition-colors hover:bg-surface-raised/60"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] font-medium text-foreground">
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
              </section>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
