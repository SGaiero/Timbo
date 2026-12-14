"use client";

import { CheckCircle2, ExternalLink, KeyRound, Loader2, Unplug } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { initialFormState } from "@/core/forms/form-state";
import {
  connectVenueMercadoPagoToken,
  disconnectVenueMercadoPago,
} from "@/features/venues/actions";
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
  const [state, formAction, pending] = useActionState(
    connectVenueMercadoPagoToken,
    initialFormState,
  );
  const [disconnecting, startDisconnect] = useTransition();
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [showTokenForm, setShowTokenForm] = useState(false);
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
    <section className="grid gap-6 md:grid-cols-[240px_1fr] md:gap-12">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
            Mercado Pago
          </h3>
          <Badge tone={mpConnected ? "success" : "neutral"}>
            {mpConnected ? "Conectado" : "Sin conectar"}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Cada reserva online entra directo a tu cuenta (se descuenta automáticamente el{" "}
          <span className="font-medium text-foreground-secondary">
            {commissionPercent}%
          </span>{" "}
          de comisión) y el turno se confirma solo.
        </p>
      </div>

      <div className="max-w-xl space-y-4">
        {mpConnected ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 text-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-4 shrink-0 text-accent" aria-hidden />
                <div>
                  <p className="font-medium text-foreground">
                    {account?.mpNickname || account?.mpEmail || "Cuenta vinculada"}
                  </p>
                  <p className="text-xs text-muted">
                    {account?.mpEmail && account.mpNickname
                      ? `${account.mpEmail} · `
                      : ""}
                    {account?.connectionType === "oauth"
                      ? "Conectado vía OAuth"
                      : "Conectado con Access Token"}
                  </p>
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {oauthEnabled ? (
                <a
                  href={`/api/mercadopago/oauth/start?venueId=${venueId}`}
                  onClick={() => setConnectingOAuth(true)}
                  aria-disabled={connectingOAuth}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover aria-disabled:pointer-events-none aria-disabled:opacity-60"
                >
                  {connectingOAuth ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <ExternalLink className="size-4" aria-hidden />
                  )}
                  {connectingOAuth
                    ? "Abriendo Mercado Pago..."
                    : "Conectar con Mercado Pago"}
                </a>
              ) : (
                <Button
                  type="button"
                  onClick={() => setShowOAuthHint((prev) => !prev)}
                >
                  <ExternalLink className="size-4" aria-hidden />
                  Conectar con Mercado Pago
                </Button>
              )}

              <button
                type="button"
                onClick={() => setShowTokenForm((prev) => !prev)}
                className="text-xs font-medium text-muted transition-colors hover:text-foreground hover:underline"
              >
                {showTokenForm
                  ? "Ocultar carga manual de token"
                  : "O pegar Access Token manual"}
              </button>
            </div>

            {!oauthEnabled && showOAuthHint ? (
              <p className="rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
                Para habilitar la conexión directa en un clic, agregá{" "}
                <code className="font-mono font-semibold">MP_CLIENT_ID</code> y{" "}
                <code className="font-mono font-semibold">MP_CLIENT_SECRET</code>{" "}
                en tu archivo <code className="font-mono">.env.local</code> (con redirect URI{" "}
                <code className="font-mono">/api/mercadopago/oauth/callback</code>). Mientras tanto podés conectarte al instante con tu Access Token manual.
              </p>
            ) : null}

            {showTokenForm ? (
              <form action={formAction} className="space-y-3 border-t border-line pt-4">
                <input type="hidden" name="venueId" value={venueId} />
                <div className="space-y-1.5">
                  <Label htmlFor={`mp-token-${venueId}`}>
                    Access Token de producción o prueba
                  </Label>
                  <Input
                    id={`mp-token-${venueId}`}
                    name="accessToken"
                    type="password"
                    required
                    autoComplete="off"
                    placeholder="APP_USR-... o TEST-..."
                  />
                  <p className="text-[11px] leading-relaxed text-muted">
                    Lo encontrás en{" "}
                    <a
                      href="https://www.mercadopago.com.ar/developers/panel/app"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-accent hover:underline"
                    >
                      Mercado Pago Developers → Tus integraciones → Credenciales
                    </a>
                    . Se guarda encriptado en el servidor y nunca se expone al navegador.
                  </p>
                </div>

                <FormAlert status={state.status} message={state.message} />

                <Button type="submit" size="sm" disabled={pending}>
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <KeyRound className="size-4" aria-hidden />
                  )}
                  {pending ? "Verificando..." : "Guardar y conectar"}
                </Button>
              </form>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
