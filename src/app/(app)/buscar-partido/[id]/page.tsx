import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CopyLinkButton } from "@/components/domain/copy-link-button";
import {
  ChallengeStatusBadge,
  FormatBadge,
} from "@/components/domain/status-badge";
import { Badge } from "@/components/ui/badge";
import { getSessionUser } from "@/core/auth/session";
import { isoToArgentinaInput } from "@/core/utils/datetime";
import { formatARS, formatDate, formatTime } from "@/core/utils/format";
import {
  reconcileBookingByExternalReference,
  reconcileBookingMercadoPagoPayment,
} from "@/features/billing/booking-mercadopago";
import { listTeamBookings } from "@/features/bookings/data/queries";
import { ApplyToChallengeForm } from "@/features/matchmaking/components/apply-to-challenge-form";
import { AttachBookingForm } from "@/features/matchmaking/components/attach-booking-form";
import { CancelChallengeButton } from "@/features/matchmaking/components/cancel-challenge-button";
import { CancelChallengeInvitationButton } from "@/features/matchmaking/components/cancel-challenge-invitation-button";
import { ChallengeSplitPaymentCard } from "@/features/matchmaking/components/challenge-split-payment-card";
import { InviteTeamForm } from "@/features/matchmaking/components/invite-team-form";
import { RespondApplicationForm } from "@/features/matchmaking/components/respond-application-form";
import { RespondChallengeInvitationButtons } from "@/features/matchmaking/components/respond-challenge-invitation-buttons";
import {
  getChallenge,
  getMatchIdByChallengeId,
  getMyPendingChallengeInvitation,
  listChallengeInvitations,
} from "@/features/matchmaking/data/queries";
import { listMyTeams } from "@/features/teams/data/queries";

export const metadata: Metadata = { title: "Partido" };

export default async function ChallengePage({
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
  if (!user) redirect(`/login?next=/buscar-partido/${id}`);

  let challenge = await getChallenge(id);
  if (!challenge) notFound();

  const teams = await listMyTeams();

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

  if (returnedOkOrPending && challenge.booking?.venueId) {
    let applied = false;
    let matchedId: string | undefined;

    if (returnedPaymentId) {
      const res = await reconcileBookingMercadoPagoPayment(
        returnedPaymentId,
        challenge.booking.venueId,
      );
      applied = res.applied;
      matchedId = res.matchId;
    }

    if (!applied && sp.pago === "ok") {
      const captainIds = teams
        .filter((team) => team.role === "captain")
        .map((team) => team.id);
      const refs: string[] = [];
      if (captainIds.includes(challenge.teamId)) {
        refs.push(`challengesplit:${challenge.id}:home:${challenge.teamId}`);
      }
      for (const teamId of captainIds) {
        if (teamId !== challenge.teamId) {
          refs.push(`challengesplit:${challenge.id}:away:${teamId}`);
        }
      }
      for (const ref of refs) {
        const res = await reconcileBookingByExternalReference(
          ref,
          challenge.booking.venueId,
        );
        if (res.applied) {
          applied = true;
          matchedId = res.matchId;
          break;
        }
      }
    }

    if (matchedId) {
      redirect(`/partidos/${matchedId}?pago=ok`);
    }
    if (applied) {
      challenge = (await getChallenge(id)) ?? challenge;
    }
  }

  if (challenge.status === "matched" && sp.pago === "ok") {
    const matchId = await getMatchIdByChallengeId(challenge.id);
    if (matchId) redirect(`/partidos/${matchId}?pago=ok`);
  }
  const homeTeam = teams.find((team) => team.id === challenge.teamId);
  const isHomeCaptain = homeTeam?.role === "captain";
  const isMember = Boolean(homeTeam);
  const isOpen = challenge.status === "open" || challenge.status === "negotiating";
  const appliedTeamIds = new Set(challenge.applications.map((app) => app.teamId));
  const myApplication = challenge.applications.find((app) =>
    teams.some((team) => team.id === app.teamId),
  );
  const eligibleTeams = teams.filter(
    (team) =>
      team.role === "captain" &&
      team.format === challenge.teamFormat &&
      team.id !== challenge.teamId &&
      !appliedTeamIds.has(team.id),
  );

  const captainTeamIds = teams
    .filter((team) => team.role === "captain")
    .map((team) => team.id);
  const [bookings, challengeInvitations, pendingInvitation] = await Promise.all([
    isHomeCaptain ? listTeamBookings(challenge.teamId) : Promise.resolve([]),
    isHomeCaptain
      ? listChallengeInvitations(challenge.id)
      : Promise.resolve([]),
    !isHomeCaptain && isOpen
      ? getMyPendingChallengeInvitation(challenge.id, captainTeamIds)
      : Promise.resolve(null),
  ]);
  const eligibleBookings = bookings.filter(
    (booking) =>
      booking.courtFormat === challenge.teamFormat &&
      new Date(booking.startsAt).getTime() > Date.now(),
  );

  const challengeDate = isoToArgentinaInput(challenge.windowStart).slice(0, 10);
  const courtSearchHref = `/canchas?city=${challenge.cityId}&date=${challengeDate}`;
  const isPrivate = challenge.visibility === "private";
  const acceptedInvitationTeamIds = new Set(
    challengeInvitations
      .filter((invitation) => invitation.status === "accepted")
      .map((invitation) => invitation.teamId),
  );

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
        <div className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
          <h1 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">
            {challenge.teamName}
          </h1>
          <FormatBadge format={challenge.teamFormat} />
          <ChallengeStatusBadge status={challenge.status} />
          {isPrivate ? <Badge tone="neutral">Privado</Badge> : null}
          {isMember ? <Badge tone="accent">Tu equipo</Badge> : null}
          <span className="w-full text-xs text-muted">
            Busca rival para {formatDate(challenge.windowStart)} ·{" "}
            {formatTime(challenge.windowStart)} a {formatTime(challenge.windowEnd)}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {pendingInvitation ? (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent/5 p-3.5">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13px] font-semibold text-foreground">
                  Te invitaron con {pendingInvitation.teamName}
                </p>
                {pendingInvitation.message ? (
                  <p className="text-xs italic text-muted">
                    “{pendingInvitation.message}”
                  </p>
                ) : null}
              </div>
              <RespondChallengeInvitationButtons
                invitationId={pendingInvitation.id}
              />
            </section>
          ) : null}
          {isHomeCaptain && isOpen ? (
            <section
              id="invitar"
              className="scroll-mt-20 overflow-hidden rounded-lg border border-line bg-surface"
            >
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Invitar rival
                </span>
              </div>
              <div className="space-y-4 p-3.5">
                <p className="text-xs text-muted">
                  Buscá al rival y enviale la invitación. No hace falta pasarle un link.
                </p>
                <InviteTeamForm challengeId={challenge.id} />

                {challengeInvitations.length > 0 ? (
                  <div className="space-y-2 border-t border-line pt-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                      Invitaciones enviadas ({challengeInvitations.length})
                    </p>
                    <ul className="divide-y divide-line rounded-md border border-line">
                      {challengeInvitations.map((invitation) => (
                        <li
                          key={invitation.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/equipos/${invitation.teamId}`}
                                className="truncate text-[13px] font-medium hover:text-accent"
                              >
                                {invitation.teamName}
                              </Link>
                              <FormatBadge format={invitation.teamFormat} />
                            </div>
                            <p className="text-xs text-muted">
                              {invitation.teamCityName || "Sin ciudad"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              tone={
                                invitation.status === "accepted"
                                  ? "success"
                                  : invitation.status === "declined"
                                    ? "danger"
                                    : invitation.status === "cancelled"
                                      ? "neutral"
                                      : "warning"
                              }
                            >
                              {invitation.status === "accepted"
                                ? "Aceptada"
                                : invitation.status === "declined"
                                  ? "Rechazada"
                                  : invitation.status === "cancelled"
                                    ? "Cancelada"
                                    : "Pendiente"}
                            </Badge>
                            {invitation.status === "pending" ? (
                              <CancelChallengeInvitationButton
                                invitationId={invitation.id}
                                teamName={invitation.teamName}
                              />
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {isMember || challenge.applications.length > 0 ? (
            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  {isMember
                    ? `Postulaciones (${challenge.applications.length})`
                    : "Tu postulación"}
                </span>
              </div>
              {challenge.applications.length === 0 ? (
                <p className="px-3.5 py-6 text-center text-xs text-muted">
                  {challengeInvitations.length > 0
                    ? "Todavía no respondieron los equipos invitados."
                    : "Todavía no hay equipos postulados."}
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {challenge.applications.map((application) => (
                    <li key={application.id} className="space-y-3 px-3.5 py-3">
                      <div className="flex items-start gap-3">
                        <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised text-xs font-bold">
                          {application.teamLogoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={application.teamLogoUrl}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            application.teamName.charAt(0).toUpperCase()
                          )}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/equipos/${application.teamId}`}
                              className="text-[13px] font-semibold hover:text-accent"
                            >
                              {application.teamName}
                            </Link>
                            <FormatBadge format={application.teamFormat} />
                            <Badge
                              tone={
                                application.status === "accepted"
                                  ? "success"
                                  : application.status === "rejected"
                                    ? "danger"
                                    : acceptedInvitationTeamIds.has(
                                          application.teamId,
                                        )
                                      ? "info"
                                      : "warning"
                              }
                            >
                              {application.status === "accepted"
                                ? "Aceptada"
                                : application.status === "rejected"
                                  ? "Rechazada"
                                  : acceptedInvitationTeamIds.has(
                                        application.teamId,
                                      )
                                    ? "Invitación aceptada"
                                    : "Pendiente"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted">
                            {application.teamCityName || "Sin ciudad"} ·{" "}
                            {application.memberCount} jugador
                            {application.memberCount === 1 ? "" : "es"}
                            {application.captainName
                              ? ` · Cap: ${application.captainName}`
                              : ""}
                            {application.played > 0
                              ? ` · ${application.played} PJ · ${application.wins} PG`
                              : ""}
                          </p>
                          {application.teamDescription ? (
                            <p className="text-xs text-foreground-secondary">
                              {application.teamDescription}
                            </p>
                          ) : null}
                          {application.message ? (
                            <p className="text-xs italic text-muted">
                              “{application.message}”
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {isHomeCaptain &&
                      application.status === "pending" &&
                      isOpen ? (
                        challenge.booking ? (
                          <RespondApplicationForm
                            applicationId={application.id}
                            challengeId={challenge.id}
                          />
                        ) : (
                          <p className="text-xs text-muted">
                            Falta la cancha para cerrar.{" "}
                            <Link
                              href="#cancha"
                              className="font-medium text-accent hover:underline"
                            >
                              Elegir cancha
                            </Link>
                          </p>
                        )
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {!isMember &&
          isOpen &&
          !(
            challenge.splitCost &&
            challenge.booking?.venueMpConnected &&
            challenge.booking.paymentStatus === "partial"
          ) ? (
            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Postular mi equipo
                </span>
              </div>
              <div className="p-3.5">
                {myApplication ? (
                  <p className="text-xs text-muted">
                    Ya enviaste una postulación con {myApplication.teamName}.
                    Estado: {myApplication.status}.
                  </p>
                ) : (
                  <ApplyToChallengeForm
                    challengeId={challenge.id}
                    teams={eligibleTeams.map((team) => ({
                      id: team.id,
                      name: team.name,
                      format: team.format,
                    }))}
                  />
                )}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="order-first space-y-4 lg:order-last">
          <div className="space-y-4 lg:sticky lg:top-16">
            {challenge.splitCost &&
            challenge.booking &&
            challenge.booking.venueMpConnected &&
            challenge.booking.priceTotal > 0 &&
            isOpen ? (
              <ChallengeSplitPaymentCard
                challengeId={challenge.id}
                homeTeamId={challenge.teamId}
                homeTeamName={challenge.teamName}
                priceTotal={challenge.booking.priceTotal}
                paymentStatus={challenge.booking.paymentStatus}
                holdExpiresAt={challenge.booking.holdExpiresAt}
                isHomeCaptain={isHomeCaptain}
                isMember={isMember}
                eligibleRivalTeams={eligibleTeams.map((team) => ({
                  id: team.id,
                  name: team.name,
                }))}
                mpNotice={
                  sp.pago === "ok" ||
                  sp.pago === "pendiente" ||
                  sp.pago === "error"
                    ? sp.pago
                    : null
                }
              />
            ) : null}
            <section className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Detalles
                </span>
              </div>
              <dl className="divide-y divide-line text-xs">
                <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                  <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                  <div>
                    <dt className="text-muted">Fecha y franja</dt>
                    <dd className="font-medium tabular-nums text-foreground">
                      {formatDate(challenge.windowStart)} ·{" "}
                      {formatTime(challenge.windowStart)}–
                      {formatTime(challenge.windowEnd)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                  <div>
                    <dt className="text-muted">Zona y gastos</dt>
                    <dd className="font-medium text-foreground">
                      {challenge.cityName} ·{" "}
                      {challenge.splitCost ? "Gastos compartidos" : "Cargo del local"}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                  <Users className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                  <div>
                    <dt className="text-muted">Local</dt>
                    <dd className="font-medium text-foreground">
                      {challenge.teamName} · {challenge.teamFormat.toUpperCase()}
                    </dd>
                  </div>
                </div>
              </dl>
              <div className="border-t border-line px-3.5 py-2.5">
                <CopyLinkButton
                  path={`/buscar-partido/${challenge.id}`}
                  label={isPrivate ? "Compartir link privado" : "Compartir partido"}
                  title={`Partido contra ${challenge.teamName}`}
                  text={`Sumate a jugar contra ${challenge.teamName} (${formatDate(challenge.windowStart)} · ${formatTime(challenge.windowStart)}) en Timbo.`}
                />
              </div>
            </section>

            <section
              id="cancha"
              className="scroll-mt-20 overflow-hidden rounded-lg border border-line bg-surface"
            >
              <div className="flex items-center justify-between border-b border-line bg-surface-sunken/70 px-3.5 py-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Cancha
                </span>
                {challenge.booking ? (
                  <Badge tone="success">Reservada</Badge>
                ) : isHomeCaptain && isOpen ? (
                  <Badge tone="warning">Falta elegir</Badge>
                ) : null}
              </div>
              <div className="space-y-3 p-3.5 text-xs">
                {challenge.booking ? (
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">
                      {challenge.booking.venueName} · {challenge.booking.courtName}
                    </p>
                    <p className="tabular-nums text-muted">
                      {formatDate(challenge.booking.startsAt)} ·{" "}
                      {formatTime(challenge.booking.startsAt)}–
                      {formatTime(challenge.booking.endsAt)} ·{" "}
                      {formatARS(challenge.booking.priceTotal)}
                    </p>
                    {challenge.booking.venueSlug ? (
                      <Link
                        href={`/canchas/${challenge.booking.venueSlug}`}
                        className="inline-block font-medium text-accent hover:underline"
                      >
                        Ver complejo
                      </Link>
                    ) : null}
                  </div>
                ) : isHomeCaptain && isOpen ? (
                  eligibleBookings.length > 0 ? (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-muted">
                        Elegí la reserva que va con el partido.
                      </p>
                      <AttachBookingForm
                        challengeId={challenge.id}
                        bookings={eligibleBookings.map((booking) => ({
                          id: booking.id,
                          startsAt: booking.startsAt,
                          venueName: booking.venueName,
                          courtName: booking.courtName,
                        }))}
                      />
                      <Link
                        href={courtSearchHref}
                        className="w-fit font-medium text-accent hover:underline"
                      >
                        Reservar otra cancha
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-muted">
                        {bookings.length > 0
                          ? "Tus reservas no son de este formato."
                          : "Reservá una cancha para el partido."}
                      </p>
                      <Link
                        href={courtSearchHref}
                        className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                      >
                        <CalendarDays className="size-3.5" aria-hidden />
                        Reservar cancha
                      </Link>
                    </div>
                  )
                ) : (
                  <p className="text-muted">
                    {challenge.hasBooking
                      ? "Cancha reservada. El detalle se muestra al confirmarse el partido."
                      : "El local todavía no eligió la cancha."}
                  </p>
                )}
              </div>
            </section>

            {isHomeCaptain && isOpen ? (
              <CancelChallengeButton challengeId={challenge.id} />
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
