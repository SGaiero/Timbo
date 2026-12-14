import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  MapPin,
  MessageCircle,
  Phone,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  FormatBadge,
  MatchStatusBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import { reconcileBookingMercadoPagoPayment } from "@/features/billing/booking-mercadopago";
import { MatchSplitPaymentCard } from "@/features/matchmaking/components/match-split-payment-card";
import {
  getMatchById,
  type MatchTeamInfo,
} from "@/features/matchmaking/data/queries";
import { RecordMatchScoreForm } from "@/features/matchmaking/components/record-match-score-form";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Partido" };

export default async function MatchDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string; payment_id?: string; collection_id?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/partidos/${id}`);

  let match = await getMatchById(id);
  if (!match) notFound();

  const returnedPaymentId = sp.payment_id ?? sp.collection_id ?? null;
  if (
    (sp.pago === "ok" || sp.pago === "pendiente") &&
    returnedPaymentId &&
    match.booking?.venueId
  ) {
    const res = await reconcileBookingMercadoPagoPayment(
      returnedPaymentId,
      match.booking.venueId,
    );
    if (res.applied) {
      match = (await getMatchById(id)) ?? match;
    }
  }

  const myTeams = await listMyTeams();
  const myTeamIds = new Set(myTeams.map((team) => team.id));
  const myCaptainTeamIds = myTeams
    .filter((team) => team.role === "captain")
    .map((team) => team.id);
  const isCaptain = myTeams.some(
    (team) =>
      team.role === "captain" &&
      (team.id === match.homeTeam.id || team.id === match.awayTeam.id),
  );
  const canRecordScore = isCaptain && match.status !== "cancelled";
  const bookingTeam = match.booking?.teamId
    ? myTeams.find((team) => team.id === match.booking!.teamId)
    : null;
  const isBookingCaptain = bookingTeam?.role === "captain";

  const mapsUrl = match.booking
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        [
          match.booking.venueName,
          match.booking.venueAddress,
          match.booking.venueCity,
        ]
          .filter(Boolean)
          .join(", "),
      )}`
    : null;

  const venueWhatsapp =
    match.booking?.venuePhone && match.booking.startsAt
      ? whatsappLink(
          match.booking.venuePhone,
          `Hola ${match.booking.venueName}, te escribo por el partido del ${formatDate(match.booking.startsAt)} a las ${formatTime(match.booking.startsAt)}.`,
        )
      : null;

  return (
    <div className="space-y-5">
      <Link
        href="/buscar-partido"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Buscar partido
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Partido
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              {match.homeTeam.name} vs {match.awayTeam.name}
            </h1>
            <FormatBadge format={match.homeTeam.format} />
          </div>
          {match.booking ? (
            <p className="text-sm text-muted">
              {formatDate(match.booking.startsAt)} ·{" "}
              {formatTime(match.booking.startsAt)}–
              {formatTime(match.booking.endsAt)} · {match.booking.venueName}
            </p>
          ) : null}
        </div>
        <MatchStatusBadge status={match.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          {match.homeScore !== null && match.awayScore !== null ? (
            <Card className="border-accent/40 bg-accent-soft/40">
              <CardContent className="flex flex-row items-center justify-between gap-4">
                <span className="text-sm font-semibold">
                  {match.homeTeam.name}
                </span>
                <span className="font-display text-3xl font-black tabular-nums">
                  {match.homeScore} – {match.awayScore}
                </span>
                <span className="text-right text-sm font-semibold">
                  {match.awayTeam.name}
                </span>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4 text-accent" aria-hidden />
                Equipos
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <TeamCard
                team={match.homeTeam}
                roleLabel="Local"
                isMine={myTeamIds.has(match.homeTeam.id)}
              />
              <TeamCard
                team={match.awayTeam}
                roleLabel="Visitante"
                isMine={myTeamIds.has(match.awayTeam.id)}
              />
            </CardContent>
          </Card>

          {canRecordScore ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-4 text-accent" aria-hidden />
                  {match.homeScore !== null
                    ? "Actualizar resultado"
                    : "Cargar resultado"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RecordMatchScoreForm
                  matchId={match.id}
                  homeTeamName={match.homeTeam.name}
                  awayTeamName={match.awayTeam.name}
                  defaultHomeScore={match.homeScore}
                  defaultAwayScore={match.awayScore}
                />
              </CardContent>
            </Card>
          ) : null}

          {match.notes ? (
            <Card>
              <CardHeader>
                <CardTitle>Notas del partido</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-foreground-secondary">
                  {match.notes}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="space-y-4 lg:sticky lg:top-20">
            {match.splitCost &&
            match.booking &&
            match.booking.venueMpConnected &&
            match.booking.priceTotal > 0 ? (
              <MatchSplitPaymentCard
                matchId={match.id}
                priceTotal={match.booking.priceTotal}
                bookingStatus={match.booking.status}
                paymentStatus={match.booking.paymentStatus}
                homeTeam={{ id: match.homeTeam.id, name: match.homeTeam.name }}
                awayTeam={{ id: match.awayTeam.id, name: match.awayTeam.name }}
                splitPayments={match.splitPayments}
                myCaptainTeamIds={myCaptainTeamIds}
                mpNotice={
                  sp.pago === "ok" ||
                  sp.pago === "pendiente" ||
                  sp.pago === "error"
                    ? sp.pago
                    : null
                }
              />
            ) : null}
            {match.booking ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-accent" aria-hidden />
                    Cancha y horario
                  </CardTitle>
                </CardHeader>
                <CardContent className="gap-4">
                  <div>
                    <p className="text-sm font-semibold">
                      {formatDate(match.booking.startsAt)}
                    </p>
                    <p className="text-2xl font-bold tracking-tight tabular-nums">
                      {formatTime(match.booking.startsAt)}–
                      {formatTime(match.booking.endsAt)}
                    </p>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm">
                    <MapPin
                      className="mt-0.5 size-4 shrink-0 text-accent"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {match.booking.venueName} · {match.booking.courtName}
                      </p>
                      <p className="text-muted">
                        {match.booking.venueAddress}
                        {match.booking.venueCity
                          ? ` · ${match.booking.venueCity}`
                          : ""}
                      </p>
                      {mapsUrl ? (
                        <Link
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-xs font-medium text-accent hover:underline"
                        >
                          Ver en el mapa
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm">
                    <Banknote
                      className="mt-0.5 size-4 shrink-0 text-accent"
                      aria-hidden
                    />
                    <div>
                      <p className="font-semibold tabular-nums">
                        {match.booking.priceTotal > 0
                          ? formatARS(match.booking.priceTotal)
                          : "Sin cargo"}
                      </p>
                      <p className="text-xs text-muted">
                        {match.splitCost
                          ? "Gastos compartidos entre ambos equipos"
                          : "Costo a cargo del equipo local"}
                      </p>
                    </div>
                  </div>

                  {match.booking.venuePhone ? (
                    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      <a
                        href={`tel:${match.booking.venuePhone}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold transition-colors hover:bg-surface-raised"
                      >
                        <Phone className="size-3.5" aria-hidden />
                        Llamar al complejo
                      </a>
                      {venueWhatsapp ? (
                        <a
                          href={venueWhatsapp}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line px-3 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
                        >
                          <MessageCircle className="size-3.5" aria-hidden />
                          WhatsApp complejo
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-2 border-t border-line pt-3">
                    {isBookingCaptain ? (
                      <Link
                        href={`/reservas/${match.booking.id}`}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
                      >
                        <Trophy className="size-4" aria-hidden />
                        Gestionar reserva
                      </Link>
                    ) : match.booking.venueSlug ? (
                      <Link
                        href={`/canchas/${match.booking.venueSlug}`}
                        className="inline-flex h-10 items-center justify-center rounded-md border border-line px-4 text-sm font-semibold transition-colors hover:bg-surface-raised"
                      >
                        Ver complejo
                      </Link>
                    ) : null}

                    {match.challengeId ? (
                      <Link
                        href={`/buscar-partido/${match.challengeId}`}
                        className="inline-flex h-9 items-center justify-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
                      >
                        <Swords className="size-3.5" aria-hidden />
                        Ver publicación original
                      </Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

function TeamCard({
  team,
  roleLabel,
  isMine,
}: {
  team: MatchTeamInfo;
  roleLabel: string;
  isMine: boolean;
}) {
  return (
    <Link
      href={`/equipos/${team.id}`}
      className="flex items-start gap-3 rounded-md border border-line bg-surface-sunken p-3 transition-colors hover:border-line-strong"
    >
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-surface text-sm font-bold">
        {team.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={team.logoUrl} alt="" className="size-full object-cover" />
        ) : (
          team.name.charAt(0).toUpperCase()
        )}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-semibold">{team.name}</p>
          {isMine ? <Badge tone="accent">Tu equipo</Badge> : null}
        </div>
        <p className="text-xs text-muted">
          {roleLabel}
          {team.cityName ? ` · ${team.cityName}` : ""}
        </p>
        <p className="text-xs text-muted">
          {team.memberCount} jugador{team.memberCount === 1 ? "" : "es"}
          {team.captainName ? ` · Cap: ${team.captainName}` : ""}
        </p>
        {team.played > 0 ? (
          <p className="text-xs font-medium text-foreground-secondary">
            {team.played} PJ · {team.wins} PG
          </p>
        ) : null}
      </div>
    </Link>
  );
}
