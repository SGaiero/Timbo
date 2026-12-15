import crypto from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/core/config/env";

async function getAppReturnSuffix(): Promise<string> {
  try {
    const store = await cookies();
    return store.get("timbo_native")?.value === "1" ? "&app=1" : "";
  } catch {
    return "";
  }
}
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

const MP_API_BASE = "https://api.mercadopago.com";
const MP_AUTH_BASE = "https://auth.mercadopago.com.ar";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getMercadoPagoOAuthConfig() {
  const clientId = process.env.MP_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.MP_CLIENT_SECRET?.trim() || "";
  const stateSecret =
    process.env.MP_OAUTH_STATE_SECRET?.trim() ||
    getServiceRoleKey() ||
    "timbo-dev-oauth-secret";

  return { clientId, clientSecret, stateSecret };
}

export function isMercadoPagoOAuthConfigured(): boolean {
  const { clientId, clientSecret } = getMercadoPagoOAuthConfig();
  return clientId.length > 0 && clientSecret.length > 0;
}

function signState(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function createOAuthState(venueId: string): string {
  const { stateSecret } = getMercadoPagoOAuthConfig();
  const ts = Date.now().toString();
  const payload = `${venueId}.${ts}`;
  const sig = signState(payload, stateSecret);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export function verifyOAuthState(state: string): string | null {
  try {
    const decoded = Buffer.from(state, "base64url").toString("utf8");
    const [venueId, ts, sig] = decoded.split(".");
    if (!venueId || !ts || !sig || !UUID_REGEX.test(venueId)) return null;

    const ageMs = Date.now() - Number(ts);
    if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > 15 * 60 * 1000) {
      return null;
    }

    const { stateSecret } = getMercadoPagoOAuthConfig();
    const expected = signState(`${venueId}.${ts}`, stateSecret);
    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(sig, "utf8");
    if (
      expectedBuf.length !== actualBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return null;
    }

    return venueId;
  } catch {
    return null;
  }
}

export function getOAuthRedirectUri(siteUrl?: string): string {
  const base = (siteUrl ?? env.siteUrl).replace(/\/$/, "");
  return `${base}/api/mercadopago/oauth/callback`;
}

export function buildMercadoPagoOAuthUrl(
  venueId: string,
  siteUrl?: string,
): string {
  const { clientId } = getMercadoPagoOAuthConfig();
  if (!clientId) {
    throw new Error("Falta MP_CLIENT_ID en el servidor.");
  }

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    platform_id: "mp",
    state: createOAuthState(venueId),
    redirect_uri: getOAuthRedirectUri(siteUrl),
  });

  return `${MP_AUTH_BASE}/authorization?${params.toString()}`;
}

export type MercadoPagoOAuthTokenResponse = {
  access_token: string;
  refresh_token?: string;
  public_key?: string;
  user_id?: number | string;
  expires_in?: number;
};

export async function exchangeMercadoPagoOAuthCode(
  code: string,
  redirectUri: string,
): Promise<MercadoPagoOAuthTokenResponse> {
  const { clientId, clientSecret } = getMercadoPagoOAuthConfig();
  if (!clientId || !clientSecret) {
    throw new Error("Faltan MP_CLIENT_ID o MP_CLIENT_SECRET en el servidor.");
  }

  const response = await fetch(`${MP_API_BASE}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `No pudimos vincular Mercado Pago (${response.status}): ${text}`,
    );
  }

  return (await response.json()) as MercadoPagoOAuthTokenResponse;
}

export type MercadoPagoUserInfo = {
  id: number | string;
  nickname?: string;
  email?: string;
};

export async function verifyMercadoPagoAccessToken(
  accessToken: string,
): Promise<MercadoPagoUserInfo | null> {
  const trimmed = accessToken.trim();
  if (!trimmed) return null;

  const response = await fetch(`${MP_API_BASE}/users/me`, {
    headers: { Authorization: `Bearer ${trimmed}` },
    cache: "no-store",
  });

  if (!response.ok) return null;
  return (await response.json()) as MercadoPagoUserInfo;
}

async function refreshVenueOAuthToken(
  venueId: string,
  refreshToken: string,
): Promise<string | null> {
  const { clientId, clientSecret } = getMercadoPagoOAuthConfig();
  if (!clientId || !clientSecret) return null;

  const response = await fetch(`${MP_API_BASE}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) return null;

  const data = (await response.json()) as MercadoPagoOAuthTokenResponse;
  if (!data.access_token) return null;

  const expiresAt = data.expires_in
    ? new Date(Date.now() + data.expires_in * 1000).toISOString()
    : null;

  const admin = createAdminClient();
  await admin
    .from("venue_mercadopago_accounts")
    .update({
      access_token: data.access_token,
      ...(data.refresh_token ? { refresh_token: data.refresh_token } : {}),
      ...(data.public_key ? { public_key: data.public_key } : {}),
      ...(expiresAt ? { expires_at: expiresAt } : {}),
    })
    .eq("venue_id", venueId);

  return data.access_token;
}

export function getBookingCommissionPercent(): number {
  const raw = Number(
    process.env.TIMBO_BOOKING_COMMISSION_PERCENT ??
      process.env.NEXT_PUBLIC_TIMBO_COMMISSION_PERCENT ??
      5,
  );
  if (!Number.isFinite(raw) || raw < 0) return 5;
  return Math.min(30, raw);
}

export function calculateMarketplaceFee(
  amount: number,
  percent = getBookingCommissionPercent(),
): number {
  if (amount <= 0 || percent <= 0) return 0;
  return Math.round(amount * (percent / 100) * 100) / 100;
}

export async function getVenueMercadoPagoCredentials(venueId: string): Promise<{
  accessToken: string;
  connectionType: "oauth" | "token";
} | null> {
  if (!getServiceRoleKey()) return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("venue_mercadopago_accounts")
    .select("access_token,refresh_token,connection_type,expires_at")
    .eq("venue_id", venueId)
    .maybeSingle();

  if (!data?.access_token) return null;

  const connectionType: "oauth" | "token" =
    data.connection_type === "oauth" ? "oauth" : "token";

  if (connectionType === "oauth" && data.refresh_token && data.expires_at) {
    const expiresMs = new Date(data.expires_at).getTime();
    if (Number.isFinite(expiresMs) && expiresMs - Date.now() < 10 * 60 * 1000) {
      const refreshed = await refreshVenueOAuthToken(
        venueId,
        data.refresh_token,
      );
      if (refreshed) return { accessToken: refreshed, connectionType };
    }
  }

  return { accessToken: data.access_token, connectionType };
}

export async function getVenueMercadoPagoAccessToken(
  venueId: string,
): Promise<string | null> {
  const creds = await getVenueMercadoPagoCredentials(venueId);
  return creds?.accessToken ?? null;
}

export type BookingCheckoutResult = {
  preferenceId: string;
  checkoutUrl: string;
};

export async function createBookingCheckoutPreference(input: {
  bookingId: string;
  venueId: string;
  venueName: string;
  courtName: string;
  amount: number;
  payerEmail?: string | null;
  siteUrl?: string;
}): Promise<BookingCheckoutResult> {
  const creds = await getVenueMercadoPagoCredentials(input.venueId);
  if (!creds) {
    throw new Error("El complejo no tiene Mercado Pago conectado.");
  }
  const sellerToken = creds.accessToken;
  const marketplaceFee =
    creds.connectionType === "oauth"
      ? calculateMarketplaceFee(input.amount)
      : 0;

  const siteUrl = (input.siteUrl ?? env.siteUrl).replace(/\/$/, "");
  const isPublicSite =
    siteUrl.startsWith("https://") && !siteUrl.includes("localhost");

  const appSuffix = await getAppReturnSuffix();
  const title = `Reserva ${input.courtName} · ${input.venueName}`.slice(0, 120);
  const backUrls = {
    success: `${siteUrl}/reservas/${input.bookingId}?pago=ok${appSuffix}`,
    pending: `${siteUrl}/reservas/${input.bookingId}?pago=pendiente${appSuffix}`,
    failure: `${siteUrl}/reservas/${input.bookingId}?pago=error${appSuffix}`,
  };

  const body: Record<string, unknown> = {
    items: [
      {
        id: input.bookingId,
        title,
        quantity: 1,
        unit_price: Number(input.amount.toFixed(2)),
        currency_id: "ARS",
      },
    ],
    external_reference: `booking:${input.bookingId}`,
    statement_descriptor: "TIMBO CANCHAS",
    back_urls: backUrls,
    ...(marketplaceFee > 0 && marketplaceFee < input.amount
      ? { marketplace_fee: marketplaceFee }
      : {}),
    ...(input.payerEmail ? { payer: { email: input.payerEmail } } : {}),
    ...(isPublicSite
      ? {
          auto_return: "approved",
          notification_url: `${siteUrl}/api/mercadopago/webhook?venue_id=${input.venueId}`,
        }
      : {}),
  };

  const response = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `No pudimos iniciar el checkout de Mercado Pago (${response.status}): ${text}`,
    );
  }

  const data = (await response.json()) as {
    id: string;
    init_point?: string;
    sandbox_init_point?: string;
  };

  const isTestToken = sellerToken.startsWith("TEST-");
  const checkoutUrl =
    (isTestToken ? data.sandbox_init_point : data.init_point) ||
    data.init_point ||
    data.sandbox_init_point ||
    "";

  if (!checkoutUrl) {
    throw new Error("Mercado Pago no devolvió una URL de pago.");
  }

  return {
    preferenceId: data.id,
    checkoutUrl,
  };
}

export async function createMatchSplitCheckoutPreference(input: {
  matchId: string;
  teamId: string;
  teamName: string;
  venueId: string;
  venueName: string;
  courtName: string;
  amount: number;
  payerEmail?: string | null;
  siteUrl?: string;
}): Promise<BookingCheckoutResult> {
  const creds = await getVenueMercadoPagoCredentials(input.venueId);
  if (!creds) {
    throw new Error("El complejo no tiene Mercado Pago conectado.");
  }
  const sellerToken = creds.accessToken;
  const marketplaceFee =
    creds.connectionType === "oauth"
      ? calculateMarketplaceFee(input.amount)
      : 0;

  const siteUrl = (input.siteUrl ?? env.siteUrl).replace(/\/$/, "");
  const isPublicSite =
    siteUrl.startsWith("https://") && !siteUrl.includes("localhost");

  const title =
    `Mitad cancha ${input.courtName} · ${input.venueName} (${input.teamName})`.slice(
      0,
      120,
    );
  const appSuffix = await getAppReturnSuffix();
  const backUrls = {
    success: `${siteUrl}/partidos/${input.matchId}?pago=ok${appSuffix}`,
    pending: `${siteUrl}/partidos/${input.matchId}?pago=pendiente${appSuffix}`,
    failure: `${siteUrl}/partidos/${input.matchId}?pago=error${appSuffix}`,
  };

  const body: Record<string, unknown> = {
    items: [
      {
        id: `${input.matchId}-${input.teamId}`,
        title,
        quantity: 1,
        unit_price: Number(input.amount.toFixed(2)),
        currency_id: "ARS",
      },
    ],
    external_reference: `matchsplit:${input.matchId}:${input.teamId}`,
    statement_descriptor: "TIMBO PARTIDO",
    back_urls: backUrls,
    ...(marketplaceFee > 0 && marketplaceFee < input.amount
      ? { marketplace_fee: marketplaceFee }
      : {}),
    ...(input.payerEmail ? { payer: { email: input.payerEmail } } : {}),
    ...(isPublicSite
      ? {
          auto_return: "approved",
          notification_url: `${siteUrl}/api/mercadopago/webhook?venue_id=${input.venueId}`,
        }
      : {}),
  };

  const response = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `No pudimos iniciar el checkout de Mercado Pago (${response.status}): ${text}`,
    );
  }

  const data = (await response.json()) as {
    id: string;
    init_point?: string;
    sandbox_init_point?: string;
  };

  const isTestToken = sellerToken.startsWith("TEST-");
  const checkoutUrl =
    (isTestToken ? data.sandbox_init_point : data.init_point) ||
    data.init_point ||
    data.sandbox_init_point ||
    "";

  if (!checkoutUrl) {
    throw new Error("Mercado Pago no devolvió una URL de pago.");
  }

  return {
    preferenceId: data.id,
    checkoutUrl,
  };
}

export async function createChallengeSplitCheckoutPreference(input: {
  challengeId: string;
  teamId: string;
  teamName: string;
  side: "home" | "away";
  venueId: string;
  venueName: string;
  courtName: string;
  amount: number;
  payerEmail?: string | null;
  siteUrl?: string;
}): Promise<BookingCheckoutResult> {
  const creds = await getVenueMercadoPagoCredentials(input.venueId);
  if (!creds) {
    throw new Error("El complejo no tiene Mercado Pago conectado.");
  }
  const sellerToken = creds.accessToken;
  const marketplaceFee =
    creds.connectionType === "oauth"
      ? calculateMarketplaceFee(input.amount)
      : 0;

  const siteUrl = (input.siteUrl ?? env.siteUrl).replace(/\/$/, "");
  const isPublicSite =
    siteUrl.startsWith("https://") && !siteUrl.includes("localhost");

  const title =
    `Mitad cancha ${input.courtName} · ${input.venueName} (${input.teamName})`.slice(
      0,
      120,
    );
  const appSuffix = await getAppReturnSuffix();
  const backUrls = {
    success: `${siteUrl}/buscar-partido/${input.challengeId}?pago=ok${appSuffix}`,
    pending: `${siteUrl}/buscar-partido/${input.challengeId}?pago=pendiente${appSuffix}`,
    failure: `${siteUrl}/buscar-partido/${input.challengeId}?pago=error${appSuffix}`,
  };

  const body: Record<string, unknown> = {
    items: [
      {
        id: `${input.challengeId}-${input.side}-${input.teamId}`,
        title,
        quantity: 1,
        unit_price: Number(input.amount.toFixed(2)),
        currency_id: "ARS",
      },
    ],
    external_reference: `challengesplit:${input.challengeId}:${input.side}:${input.teamId}`,
    statement_descriptor: "TIMBO PARTIDO",
    back_urls: backUrls,
    ...(marketplaceFee > 0 && marketplaceFee < input.amount
      ? { marketplace_fee: marketplaceFee }
      : {}),
    ...(input.payerEmail ? { payer: { email: input.payerEmail } } : {}),
    ...(isPublicSite
      ? {
          auto_return: "approved",
          notification_url: `${siteUrl}/api/mercadopago/webhook?venue_id=${input.venueId}`,
        }
      : {}),
  };

  const response = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sellerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `No pudimos iniciar el checkout de Mercado Pago (${response.status}): ${text}`,
    );
  }

  const data = (await response.json()) as {
    id: string;
    init_point?: string;
    sandbox_init_point?: string;
  };

  const isTestToken = sellerToken.startsWith("TEST-");
  const checkoutUrl =
    (isTestToken ? data.sandbox_init_point : data.init_point) ||
    data.init_point ||
    data.sandbox_init_point ||
    "";

  if (!checkoutUrl) {
    throw new Error("Mercado Pago no devolvió una URL de pago.");
  }

  return {
    preferenceId: data.id,
    checkoutUrl,
  };
}

type MercadoPagoSellerPayment = {
  id: number | string;
  status: string;
  transaction_amount?: number;
  external_reference?: string | null;
  order?: { id?: number | string } | null;
};

async function refundSingleMercadoPagoPayment(
  paymentId: string,
  sellerToken: string,
): Promise<boolean> {
  try {
    const response = await fetch(
      `${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}/refunds`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${sellerToken}`,
          "Content-Type": "application/json",
        },
        body: "{}",
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}

async function applyMercadoPagoPaymentRecord(
  payment: MercadoPagoSellerPayment,
  sellerToken?: string,
): Promise<{
  applied: boolean;
  bookingId?: string;
  matchId?: string;
  status?: string;
  error?: string;
}> {
  if (payment.status !== "approved") {
    return { applied: false, status: payment.status };
  }

  const ref = payment.external_reference ?? "";
  const admin = createAdminClient();

  if (ref.startsWith("challengesplit:")) {
    const [, challengeId, side, teamId] = ref.split(":");
    if (
      !challengeId ||
      !teamId ||
      (side !== "home" && side !== "away") ||
      !UUID_REGEX.test(challengeId) ||
      !UUID_REGEX.test(teamId)
    ) {
      return { applied: false };
    }

    const { data, error } = await admin.rpc("apply_challenge_split_payment", {
      p_challenge_id: challengeId,
      p_team_id: teamId,
      p_side: side,
      p_external_id: String(payment.id),
      p_preference_id: "",
      p_amount: payment.transaction_amount ?? 0,
      p_raw_payload: payment as unknown as NonNullable<Json>,
    });

    if (error) {
      console.error(
        "[mp-challengesplit-reconcile] Error aplicando pago:",
        error.message,
      );
      return { applied: false, error: error.message };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (row?.already_matched && sellerToken) {
      await refundSingleMercadoPagoPayment(String(payment.id), sellerToken);
      return { applied: false, status: "refunded_duplicate" };
    }

    return {
      applied: true,
      ...(row?.booking_id ? { bookingId: row.booking_id } : {}),
      ...(row?.match_id ? { matchId: row.match_id } : {}),
    };
  }

  if (ref.startsWith("matchsplit:")) {
    const [, matchId, teamId] = ref.split(":");
    if (
      !matchId ||
      !teamId ||
      !UUID_REGEX.test(matchId) ||
      !UUID_REGEX.test(teamId)
    ) {
      return { applied: false };
    }

    const { data, error } = await admin.rpc("apply_match_split_payment", {
      p_match_id: matchId,
      p_team_id: teamId,
      p_external_id: String(payment.id),
      p_preference_id: "",
      p_amount: payment.transaction_amount ?? 0,
      p_raw_payload: payment as unknown as NonNullable<Json>,
    });

    if (error) {
      console.error("[mp-matchsplit-reconcile] Error aplicando pago:", error.message);
      return { applied: false, error: error.message };
    }

    return { applied: true, matchId, ...(data?.id ? { bookingId: data.id } : {}) };
  }

  const bookingId = ref.startsWith("booking:")
    ? ref.slice("booking:".length)
    : ref;

  if (!UUID_REGEX.test(bookingId)) {
    return { applied: false };
  }

  const { error } = await admin.rpc("apply_booking_payment", {
    p_booking_id: bookingId,
    p_external_id: String(payment.id),
    p_preference_id: "",
    p_amount: payment.transaction_amount ?? 0,
    p_raw_payload: payment as unknown as NonNullable<Json>,
  });

  if (error) {
    console.error("[mp-booking-reconcile] Error aplicando pago:", error.message);
    return { applied: false, error: error.message };
  }

  return { applied: true, bookingId };
}

export async function reconcileBookingMercadoPagoPayment(
  paymentId: string,
  venueId: string,
): Promise<{
  applied: boolean;
  bookingId?: string;
  matchId?: string;
  status?: string;
  error?: string;
}> {
  if (!getServiceRoleKey()) {
    return { applied: false, error: "Falta SUPABASE_SECRET_KEY" };
  }

  const sellerToken = await getVenueMercadoPagoAccessToken(venueId);
  if (!sellerToken) {
    return { applied: false, error: "Complejo sin Mercado Pago conectado" };
  }

  const response = await fetch(
    `${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: { Authorization: `Bearer ${sellerToken}` },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    return { applied: false };
  }

  const payment = (await response.json()) as MercadoPagoSellerPayment;
  return applyMercadoPagoPaymentRecord(payment, sellerToken);
}

/**
 * Fallback cuando Mercado Pago redirige sin `payment_id` en la URL: busca el
 * pago aprobado más reciente por `external_reference`.
 */
export async function reconcileBookingByExternalReference(
  externalReference: string,
  venueId: string,
): Promise<{
  applied: boolean;
  bookingId?: string;
  matchId?: string;
  status?: string;
  error?: string;
}> {
  if (!getServiceRoleKey()) {
    return { applied: false, error: "Falta SUPABASE_SECRET_KEY" };
  }

  const sellerToken = await getVenueMercadoPagoAccessToken(venueId);
  if (!sellerToken) {
    return { applied: false, error: "Complejo sin Mercado Pago conectado" };
  }

  const params = new URLSearchParams({
    external_reference: externalReference,
    status: "approved",
    sort: "date_created",
    criteria: "desc",
    limit: "5",
  });

  const response = await fetch(
    `${MP_API_BASE}/v1/payments/search?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${sellerToken}` },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    return { applied: false };
  }

  const data = (await response.json()) as {
    results?: MercadoPagoSellerPayment[];
  };
  const approved = data.results?.find((item) => item.status === "approved");
  if (!approved) {
    return { applied: false };
  }

  return applyMercadoPagoPaymentRecord(approved, sellerToken);
}

export async function refundBookingMercadoPagoPayments(
  bookingId: string,
  venueId: string,
): Promise<{ refundedCount: number; errors: string[] }> {
  if (!getServiceRoleKey()) {
    return { refundedCount: 0, errors: ["Falta SUPABASE_SECRET_KEY"] };
  }

  const admin = createAdminClient();
  const { data: payments, error: queryError } = await admin
    .from("booking_payments")
    .select("id,external_id")
    .eq("booking_id", bookingId)
    .eq("status", "approved")
    .is("refunded_at", null);

  if (queryError || !payments || payments.length === 0) {
    return { refundedCount: 0, errors: queryError ? [queryError.message] : [] };
  }

  const sellerToken = await getVenueMercadoPagoAccessToken(venueId);
  if (!sellerToken) {
    return {
      refundedCount: 0,
      errors: ["El complejo no tiene Mercado Pago conectado para reembolsar."],
    };
  }

  let refundedCount = 0;
  const errors: string[] = [];

  for (const payment of payments) {
    if (!payment.external_id) continue;

    try {
      const response = await fetch(
        `${MP_API_BASE}/v1/payments/${encodeURIComponent(payment.external_id)}/refunds`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${sellerToken}`,
            "Content-Type": "application/json",
          },
          body: "{}",
        },
      );

      if (response.ok) {
        await admin
          .from("booking_payments")
          .update({
            status: "refunded",
            refunded_at: new Date().toISOString(),
          })
          .eq("id", payment.id);
        refundedCount += 1;
      } else {
        const text = await response.text().catch(() => "");
        errors.push(`Pago ${payment.external_id}: ${response.status} ${text}`);
      }
    } catch (err) {
      errors.push(
        `Pago ${payment.external_id}: ${err instanceof Error ? err.message : "Error de red"}`,
      );
    }
  }

  if (refundedCount > 0) {
    await admin
      .from("bookings")
      .update({ payment_status: "refunded" })
      .eq("id", bookingId);
  }

  return { refundedCount, errors };
}

/**
 * Vence reservas 50/50 que quedaron con un solo pago ('partial') al llegar
 * al límite (hold_expires_at o 2 horas antes del turno), reembolsa la primera
 * mitad vía Mercado Pago y libera la cancha.
 */
export async function expireAndRefundUnmatchedSplitBookings(): Promise<{
  expiredCount: number;
  refundedCount: number;
  errors: string[];
}> {
  if (!getServiceRoleKey()) {
    return { expiredCount: 0, refundedCount: 0, errors: [] };
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const twoHoursFromNowIso = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

  const { data: candidates, error } = await admin
    .from("bookings")
    .select("id,starts_at,hold_expires_at,courts(venue_id)")
    .eq("status", "pending")
    .eq("payment_status", "partial")
    .or(`hold_expires_at.lte.${nowIso},starts_at.lte.${twoHoursFromNowIso}`)
    .limit(50);

  if (error || !candidates || candidates.length === 0) {
    return {
      expiredCount: 0,
      refundedCount: 0,
      errors: error ? [error.message] : [],
    };
  }

  let expiredCount = 0;
  let refundedCount = 0;
  const errors: string[] = [];

  for (const booking of candidates) {
    const venueId = booking.courts?.venue_id;
    if (venueId) {
      const res = await refundBookingMercadoPagoPayments(booking.id, venueId);
      refundedCount += res.refundedCount;
      errors.push(...res.errors);
    }

    const { error: expireError } = await admin
      .from("bookings")
      .update({
        status: "expired",
        cancellation_reason:
          "Sin rival antes del límite (reembolso automático)",
        hold_expires_at: null,
      })
      .eq("id", booking.id)
      .eq("status", "pending");

    if (expireError) {
      errors.push(`Reserva ${booking.id}: ${expireError.message}`);
      continue;
    }

    await admin
      .from("challenges")
      .update({ status: "expired" })
      .eq("booking_id", booking.id)
      .in("status", ["open", "negotiating"]);

    expiredCount += 1;
  }

  return { expiredCount, refundedCount, errors };
}
