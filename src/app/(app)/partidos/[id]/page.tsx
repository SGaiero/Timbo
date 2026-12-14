import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  MapPin,
  MessageCircle,
  Phone,
  Swords,
  Trophy,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  FormatBadge,
  MatchStatusBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import { whatsappLink } from "@/core/utils/whatsapp";
import {
  reconcileBookingByExternalReference,
  reconcileBookingMercadoPagoPayment,
} from "@/features/billing/booking-mercadopago";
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
  searchParams: Promise<{
    pago?: string;
    payment_id?: string;
    collection_id?: string;
    status?: string;
    collection_status?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/partidos/${id}`);

  let match = await getMatchById(id);
  if (!match) notFound();

  const rawPaymentId = sp.payment_id ?? sp.collection_id ?? "";
  const returnedPaymentId =
    rawPaymentId && rawPaymentId !== "null" && rawPaymentId !== "undefined"
      ? rawPaymentId
      : "";
  const returnedOkOrPending =
    sp.pago === "ok" ||
    sp.pago === "pendiente" ||
    sp.status === "approved" ||
    sp.collection_status === "approved";

  if (returnedOkOrPending && match.booking?.venueId) {
    let applied = false;
    if (returnedPaymentId) {
      const res = await reconcileBookingMercadoPagoPayment(
        returnedPaymentId,
        match.booking.venueId,
      );
      applied = res.applied;
    }
    if (!applied && sp.pago === "ok") {
      const [homeRes, awayRes] = await Promise.all([
        reconcileBookingByExternalReference(
          `matchsplit:${match.id}:${match.homeTeam.id}`,
          match.booking.venueId,
        ),
        reconcileBookingByExternalReference(
          `matchsplit:${match.id}:${match.awayTeam.id}`,
          match.booking.venueId,
        ),
      ]);
      applied = homeRes.applied || awayRes.applied;
    }
    if (applied) {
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
    <div className="space-y-6">
      <div>
        <Link
          href="/buscar-partido"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Buscar partido
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">
                {match.homeTeam.name} vs {match.awayTeam.name}
              </h1>
              <FormatBadge format={match.homeTeam.format} />
            </div>
            {match.booking ? (
              <p className="text-xs text-muted">
                {formatDate(match.booking.startsAt)} ·{" "}
                {formatTime(match.booking.startsAt)}–
                {formatTime(match.booking.endsAt)} · {match.booking.venueName}
              </p>
            ) : null}
          </div>
          <MatchStatusBadge status={match.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {match.homeScore !== null && match.awayScore !== null ? (
            <div className="flex items-center justify-between gap-4 rounded-lg border border-accent/30 bg-accent-soft/40 px-4 py-3">
              <span className="text-[13px] font-semibold">
                {match.homeTeam.name}
              </span>
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {match.homeScore} – {match.awayScore}
              </span>
              <span className="text-right text-[13px] font-semibold">
                {match.awayTeam.name}
              </span>
            </div>
          ) : null}

          <section className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Equipos
              </span>
            </div>
            <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <TeamRow
                team={match.homeTeam}
                roleLabel="Local"
                isMine={myTeamIds.has(match.homeTeam.id)}
              />
              <TeamRow
                team={match.awayTeam}
                roleLabel="Visitante"
                isMine={myTeamIds.has(match.awayTeam.id)}
              />
            </div>
          </section>

          {canRecordScore ? (
            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  {match.homeScore !== null
                    ? "Actualizar resultado"
                    : "Cargar resultado"}
                </span>
              </div>
              <div className="p-3.5">
                <RecordMatchScoreForm
                  matchId={match.id}
                  homeTeamName={match.homeTeam.name}
                  awayTeamName={match.awayTeam.name}
                  defaultHomeScore={match.homeScore}
                  defaultAwayScore={match.awayScore}
                />
              </div>
            </section>
          ) : null}

          {match.notes ? (
            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Notas
                </span>
              </div>
              <p className="px-3.5 py-3 text-xs text-foreground-secondary">
                {match.notes}
              </p>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="space-y-4 lg:sticky lg:top-16">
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
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Cancha y horario
                  </span>
                </div>
                <dl className="divide-y divide-line text-xs">
                  <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                    <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    <div>
                      <dt className="text-muted">Fecha y hora</dt>
                      <dd className="font-medium tabular-nums text-foreground">
                        {formatDate(match.booking.startsAt)} ·{" "}
                        {formatTime(match.booking.startsAt)}–
                        {formatTime(match.booking.endsAt)}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    <div className="min-w-0">
                      <dt className="text-muted">Complejo</dt>
                      <dd className="font-medium text-foreground">
                        {match.booking.venueName} · {match.booking.courtName}
                      </dd>
                      <p className="text-muted">
                        {match.booking.venueAddress}
                        {match.booking.venueCity ? ` · ${match.booking.venueCity}` : ""}
                      </p>
                      {mapsUrl ? (
                        <Link
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-block font-medium text-accent hover:underline"
                        >
                          Ver en el mapa
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                    <Banknote className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    <div>
                      <dt className="text-muted">Total</dt>
                      <dd className="font-medium tabular-nums text-foreground">
                        {match.booking.priceTotal > 0
                          ? formatARS(match.booking.priceTotal)
                          : "Sin cargo"}
                      </dd>
                      <p className="text-muted">
                        {match.splitCost
                          ? "Gastos compartidos entre ambos equipos"
                          : "Costo a cargo del equipo local"}
                      </p>
                    </div>
                  </div>
                </dl>

                <div className="flex flex-col gap-2 border-t border-line px-3.5 py-3 text-xs">
                  {match.booking.venuePhone ? (
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${match.booking.venuePhone}`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 font-medium hover:bg-surface-raised"
                      >
                        <Phone className="size-3" aria-hidden />
                        Llamar
                      </a>
                      {venueWhatsapp ? (
                        <a
                          href={venueWhatsapp}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-line px-2.5 font-medium text-accent hover:bg-accent-soft"
                        >
                          <MessageCircle className="size-3" aria-hidden />
                          WhatsApp
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  {isBookingCaptain ? (
                    <Link
                      href={`/reservas/${match.booking.id}`}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-accent px-3 font-semibold text-accent-contrast hover:bg-accent-hover"
                    >
                      <Trophy className="size-3.5" aria-hidden />
                      Gestionar reserva
                    </Link>
                  ) : match.booking.venueSlug ? (
                    <Link
                      href={`/canchas/${match.booking.venueSlug}`}
                      className="inline-flex h-8 items-center justify-center rounded-md border border-line px-3 font-medium hover:bg-surface-raised"
                    >
                      Ver complejo
                    </Link>
                  ) : null}

                  {match.challengeId ? (
                    <Link
                      href={`/buscar-partido/${match.challengeId}`}
                      className="inline-flex items-center justify-center gap-1 pt-1 text-muted hover:text-foreground"
                    >
                      <Swords className="size-3" aria-hidden />
                      Ver publicación original
                    </Link>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

function TeamRow({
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
      className="flex items-start gap-3 p-3.5 transition-colors hover:bg-surface-raised/60"
    >
      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
        {team.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={team.logoUrl} alt="" className="size-full object-cover" />
        ) : (
          team.name.charAt(0).toUpperCase()
        )}
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate text-[13px] font-medium text-foreground">
            {team.name}
          </p>
          {isMine ? <Badge tone="accent">Tu equipo</Badge> : null}
        </div>
        <p className="text-xs text-muted">
          {roleLabel}
          {team.cityName ? ` · ${team.cityName}` : ""}
        </p>
        <p className="text-xs text-muted">
          {team.memberCount} jugador{team.memberCount === 1 ? "" : "es"}
          {team.captainName ? ` · Cap: ${team.captainName}` : ""}
          {team.played > 0 ? ` · ${team.played} PJ · ${team.wins} PG` : ""}
        </p>
      </div>
    </Link>
  );
}
