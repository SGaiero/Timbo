"use client";

import { CheckCircle2, ExternalLink, Loader2, Unplug } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { disconnectVenueMercadoPago } from "@/features/venues/actions";
import type { VenueMercadoPagoInfo } from "@/features/venues/data/queries";

type Props = {
  venueId: string;
  mpConnected: boolean;
  account: VenueMercadoPagoInfo | null;
  oauthEnabled: boolean;
  commissionPercent?: number;
};

export function VenueMercadoPagoCard({
  venueId,
  mpConnected,
  account,
  oauthEnabled,
  commissionPercent = 5,
}: Props) {
  const router = useRouter();
  const [disconnecting, startDisconnect] = useTransition();
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [showOAuthHint, setShowOAuthHint] = useState(false);
  const [connectingOAuth, setConnectingOAuth] = useState(false);

  function handleDisconnect() {
    setDisconnectError(null);
    startDisconnect(async () => {
      const result = await disconnectVenueMercadoPago(venueId);
      if (!result.ok) {
        setDisconnectError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="grid gap-5 md:grid-cols-[240px_1fr] md:gap-12">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-sm font-semibold tracking-tight text-foreground">
            Mercado Pago
          </h3>
          <Badge tone={mpConnected ? "success" : "neutral"}>
            {mpConnected ? "Conectado" : "Sin conectar"}
          </Badge>
        </div>
        <p className="text-[11px] leading-relaxed text-muted">
          Los pagos entran directo a tu cuenta con {commissionPercent}% de comisión y el turno se confirma solo.
        </p>
      </div>

      <div className="max-w-xl space-y-3">
        {mpConnected ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
                <div>
                  <p className="font-medium text-foreground">
                    {account?.mpNickname || account?.mpEmail || "Cuenta vinculada"}
                  </p>
                  {account?.mpEmail && account.mpNickname ? (
                    <p className="text-xs text-muted">{account.mpEmail}</p>
                  ) : null}
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disconnecting}
                onClick={handleDisconnect}
                className="text-danger hover:bg-danger-soft hover:text-danger"
              >
                {disconnecting ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Unplug className="size-3.5" aria-hidden />
                )}
                {disconnecting ? "Desconectando..." : "Desconectar"}
              </Button>
            </div>

            {disconnectError ? (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
                {disconnectError}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {oauthEnabled ? (
              <a
                href={`/api/mercadopago/oauth/start?venueId=${venueId}`}
                onClick={() => setConnectingOAuth(true)}
                aria-disabled={connectingOAuth}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover aria-disabled:pointer-events-none aria-disabled:opacity-60"
              >
                {connectingOAuth ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <ExternalLink className="size-3.5" aria-hidden />
                )}
                {connectingOAuth
                  ? "Abriendo Mercado Pago..."
                  : "Conectar con Mercado Pago"}
              </a>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowOAuthHint((prev) => !prev)}
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Conectar con Mercado Pago
              </Button>
            )}

            {!oauthEnabled && showOAuthHint ? (
              <p className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-[11px] leading-relaxed text-warning">
                Faltan <code className="font-mono font-semibold">MP_CLIENT_ID</code> y{" "}
                <code className="font-mono font-semibold">MP_CLIENT_SECRET</code> en el entorno para habilitar OAuth.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
