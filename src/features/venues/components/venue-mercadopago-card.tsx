"use client";

import { ExternalLink, Loader2, Unplug } from "lucide-react";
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
};

export function VenueMercadoPagoCard({
  venueId,
  mpConnected,
  account,
  oauthEnabled,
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

  const accountLabel =
    account?.mpNickname || account?.mpEmail || "Cuenta vinculada";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">
              Mercado Pago
            </span>
            <Badge tone={mpConnected ? "success" : "neutral"}>
              {mpConnected ? "Conectado" : "Sin conectar"}
            </Badge>
          </div>
          {mpConnected ? (
            <p className="truncate text-xs text-muted">
              {accountLabel}
              {account?.mpEmail && account.mpNickname
                ? ` · ${account.mpEmail}`
                : ""}
            </p>
          ) : null}
        </div>

        {mpConnected ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disconnecting}
            onClick={handleDisconnect}
            className="text-muted hover:bg-danger-soft hover:text-danger"
          >
            {disconnecting ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Unplug className="size-3.5" aria-hidden />
            )}
            {disconnecting ? "Desconectando..." : "Desconectar"}
          </Button>
        ) : oauthEnabled ? (
          <a
            href={`/api/mercadopago/oauth/start?venueId=${venueId}`}
            onClick={() => setConnectingOAuth(true)}
            aria-disabled={connectingOAuth}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover aria-disabled:pointer-events-none aria-disabled:opacity-60"
          >
            {connectingOAuth ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <ExternalLink className="size-3.5" aria-hidden />
            )}
            {connectingOAuth ? "Abriendo..." : "Conectar"}
          </a>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowOAuthHint((prev) => !prev)}
          >
            <ExternalLink className="size-3.5" aria-hidden />
            Conectar
          </Button>
        )}
      </div>

      {disconnectError ? (
        <p className="rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
          {disconnectError}
        </p>
      ) : null}

      {!mpConnected && !oauthEnabled && showOAuthHint ? (
        <p className="rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-[11px] text-warning">
          Faltan <code className="font-mono font-semibold">MP_CLIENT_ID</code> y{" "}
          <code className="font-mono font-semibold">MP_CLIENT_SECRET</code> en el entorno.
        </p>
      ) : null}
    </div>
  );
}
