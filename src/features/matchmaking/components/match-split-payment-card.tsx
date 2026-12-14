"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Clock, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatARS } from "@/core/utils/format";
import { payMatchSplitShare } from "@/features/matchmaking/actions";
import type { MatchSplitPayment } from "@/features/matchmaking/data/queries";

export function MatchSplitPaymentCard({
  matchId,
  priceTotal,
  bookingStatus,
  paymentStatus,
  homeTeam,
  awayTeam,
  splitPayments,
  myCaptainTeamIds,
  mpNotice,
}: {
  matchId: string;
  priceTotal: number;
  bookingStatus: string;
  paymentStatus: string;
  homeTeam: { id: string; name: string };
  awayTeam: { id: string; name: string };
  splitPayments: MatchSplitPayment[];
  myCaptainTeamIds: string[];
  mpNotice?: "ok" | "pendiente" | "error" | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [redirecting, setRedirecting] = useState(false);

  const isBusy = isPending || redirecting;
  const homePaid = splitPayments.some((p) => p.teamSide === "home");
  const awayPaid = splitPayments.some((p) => p.teamSide === "away");
  const paidCount = (homePaid ? 1 : 0) + (awayPaid ? 1 : 0);
  const halfAmount = Math.round((priceTotal / 2) * 100) / 100;

  const myUnpaidTeam = [
    { ...homeTeam, paid: homePaid },
    { ...awayTeam, paid: awayPaid },
  ].find((team) => myCaptainTeamIds.includes(team.id) && !team.paid);

  const canPay =
    Boolean(myUnpaidTeam) &&
    (bookingStatus === "pending" || bookingStatus === "confirmed") &&
    paymentStatus !== "approved" &&
    paymentStatus !== "refunded";

  function handlePay(teamId: string) {
    setError(null);
    startTransition(async () => {
      const result = await payMatchSplitShare(matchId, teamId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRedirecting(true);
      window.location.href = result.data.checkoutUrl;
    });
  }

  return (
    <Card className="border-accent/30">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="size-4 text-accent" aria-hidden />
            Pago dividido (50/50)
          </CardTitle>
          <Badge tone={paidCount >= 2 || paymentStatus === "approved" ? "accent" : "warning"}>
            {paymentStatus === "refunded"
              ? "Reembolsado"
              : paidCount >= 2 || paymentStatus === "approved"
                ? "2/2 pagado"
                : `${paidCount}/2 pagado`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {mpNotice === "ok" && paidCount < 2 ? (
          <p className="rounded-sm bg-accent-soft px-3 py-2 text-xs font-medium text-accent">
            Tu pago fue registrado. La reserva se confirma automáticamente cuando el rival pague su mitad.
          </p>
        ) : null}
        {mpNotice === "pendiente" ? (
          <p className="rounded-sm bg-surface-sunken px-3 py-2 text-xs text-muted">
            Tu pago quedó pendiente de acreditación en Mercado Pago.
          </p>
        ) : null}
        {mpNotice === "error" ? (
          <p className="rounded-sm bg-danger/10 px-3 py-2 text-xs text-danger">
            El pago no se completó. Podés intentar nuevamente.
          </p>
        ) : null}

        <div className="space-y-2 rounded-sm bg-surface-sunken p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{homeTeam.name} (Local)</span>
            {homePaid ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                <CheckCircle2 className="size-3.5" aria-hidden />
                Pagado ({formatARS(halfAmount)})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock className="size-3.5" aria-hidden />
                Pendiente ({formatARS(halfAmount)})
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{awayTeam.name} (Visitante)</span>
            {awayPaid ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                <CheckCircle2 className="size-3.5" aria-hidden />
                Pagado ({formatARS(halfAmount)})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock className="size-3.5" aria-hidden />
                Pendiente ({formatARS(halfAmount)})
              </span>
            )}
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs text-muted">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
          <span>
            {paidCount >= 2 || paymentStatus === "approved"
              ? "Ambos equipos pagaron su 50%. El turno quedó confirmado en el complejo."
              : "Cada equipo paga su mitad directo al complejo. Si la reserva se cancela porque el rival no paga, se reembolsa automático."}
          </span>
        </p>

        {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}

        {canPay && myUnpaidTeam ? (
          <Button
            type="button"
            className="w-full"
            disabled={isBusy}
            onClick={() => handlePay(myUnpaidTeam.id)}
          >
            {isBusy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <CreditCard className="size-4" aria-hidden />
            )}
            {isBusy
              ? "Abriendo Mercado Pago..."
              : `Pagar mi mitad (${formatARS(halfAmount)})`}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
