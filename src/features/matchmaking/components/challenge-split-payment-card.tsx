"use client";

import { CheckCircle2, Clock, CreditCard, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatARS, formatTime } from "@/core/utils/format";
import { payChallengeSplitShare } from "@/features/matchmaking/actions";

export function ChallengeSplitPaymentCard({
  challengeId,
  homeTeamId,
  homeTeamName,
  priceTotal,
  paymentStatus,
  holdExpiresAt,
  isHomeCaptain,
  isMember,
  eligibleRivalTeams,
  mpNotice,
}: {
  challengeId: string;
  homeTeamId: string;
  homeTeamName: string;
  priceTotal: number;
  paymentStatus: string;
  holdExpiresAt: string | null;
  isHomeCaptain: boolean;
  isMember: boolean;
  eligibleRivalTeams: Array<{ id: string; name: string }>;
  mpNotice?: "ok" | "pendiente" | "error" | null;
}) {
  const [selectedTeamId, setSelectedTeamId] = useState(
    eligibleRivalTeams[0]?.id ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [redirecting, setRedirecting] = useState(false);

  const isBusy = isPending || redirecting;
  const halfAmount = Math.round((priceTotal / 2) * 100) / 100;
  const homePaid = paymentStatus === "partial" || paymentStatus === "approved";
  const fullyPaid = paymentStatus === "approved";

  function handlePay(teamId: string) {
    if (!teamId) return;
    setError(null);
    startTransition(async () => {
      const result = await payChallengeSplitShare(challengeId, teamId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRedirecting(true);
      window.location.href = result.data.checkoutUrl;
    });
  }

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-sunken/70 px-3.5 py-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
          <CreditCard className="size-3.5 text-accent" aria-hidden />
          Pago 50/50
        </span>
        <Badge tone={fullyPaid ? "success" : homePaid ? "info" : "warning"}>
          {fullyPaid
            ? "Confirmado"
            : homePaid
              ? "50% pago"
              : "Pendiente"}
        </Badge>
      </div>

      <div className="space-y-3 p-3.5 text-xs">
        <div className="divide-y divide-line rounded-md border border-line bg-surface-sunken/50">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="truncate font-medium text-foreground">
              {homeTeamName}
            </span>
            {homePaid ? (
              <span className="inline-flex shrink-0 items-center gap-1 font-medium tabular-nums text-success">
                <CheckCircle2 className="size-3.5" aria-hidden />
                {formatARS(halfAmount)}
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-muted">
                <Clock className="size-3.5" aria-hidden />
                {formatARS(halfAmount)}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="text-muted">Rival</span>
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-foreground">
              {fullyPaid ? (
                <>
                  <CheckCircle2 className="size-3.5 text-success" aria-hidden />
                  {formatARS(halfAmount)}
                </>
              ) : (
                <>
                  <Clock className="size-3.5 text-muted" aria-hidden />
                  {formatARS(halfAmount)}
                </>
              )}
            </span>
          </div>
        </div>

        {mpNotice === "ok" && !fullyPaid ? (
          <p className="rounded-md bg-success-soft px-3 py-2 text-success">
            Tu mitad está paga. Esperando rival para confirmar.
          </p>
        ) : null}
        {mpNotice === "pendiente" ? (
          <p className="rounded-md bg-surface-sunken px-3 py-2 text-muted">
            Pago pendiente de acreditación en Mercado Pago.
          </p>
        ) : null}
        {mpNotice === "error" ? (
          <p className="rounded-md bg-danger-soft px-3 py-2 text-danger">
            El pago no se completó. Podés intentar de nuevo.
          </p>
        ) : null}

        {error ? <p className="font-medium text-danger">{error}</p> : null}

        {isHomeCaptain && !homePaid ? (
          <Button
            type="button"
            className="w-full"
            disabled={isBusy}
            onClick={() => handlePay(homeTeamId)}
          >
            {isBusy ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <CreditCard className="size-3.5" aria-hidden />
            )}
            {isBusy
              ? "Abriendo Mercado Pago..."
              : `Pagar mi mitad (${formatARS(halfAmount)})`}
          </Button>
        ) : null}

        {isMember && homePaid && !fullyPaid ? (
          <p className="text-muted">
            {holdExpiresAt
              ? `Si nadie se suma antes de las ${formatTime(holdExpiresAt)}, se reembolsa automático.`
              : "Si no se suma un rival a tiempo, se reembolsa automático."}
          </p>
        ) : null}

        {!isMember && homePaid && !fullyPaid ? (
          eligibleRivalTeams.length > 0 ? (
            <div className="space-y-2">
              {eligibleRivalTeams.length > 1 ? (
                <Select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  aria-label="Elegir equipo"
                  className="h-8 text-xs"
                >
                  {eligibleRivalTeams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </Select>
              ) : null}
              <Button
                type="button"
                className="w-full"
                disabled={isBusy || !selectedTeamId}
                onClick={() => handlePay(selectedTeamId)}
              >
                {isBusy ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <CreditCard className="size-3.5" aria-hidden />
                )}
                {isBusy
                  ? "Abriendo Mercado Pago..."
                  : `Pagar ${formatARS(halfAmount)} y jugar`}
              </Button>
            </div>
          ) : (
            <p className="text-muted">
              Necesitás ser capitán de un equipo del mismo formato.{" "}
              <Link href="/equipos" className="font-medium text-accent hover:underline">
                Crear equipo
              </Link>
            </p>
          )
        ) : null}
      </div>
    </section>
  );
}
