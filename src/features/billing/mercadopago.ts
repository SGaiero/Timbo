import crypto from "node:crypto";
import { env } from "@/core/config/env";

const MP_API_BASE = "https://api.mercadopago.com";

export function getMercadoPagoConfig() {
  const accessToken =
    process.env.MP_ACCESS_TOKEN?.trim() ||
    process.env.MP_ACCESS_TOKEN_TEST?.trim() ||
    "";
  const webhookSecret =
    process.env.MP_WEBHOOK_SECRET?.trim() ||
    process.env.MP_WEBHOOK_SECRET_TEST?.trim() ||
    "";
  const rawPrice = Number(process.env.MP_SUBSCRIPTION_PRICE_ARS ?? "25000");
  const rawDays = Number(process.env.MP_SUBSCRIPTION_DAYS ?? "30");

  return {
    accessToken,
    webhookSecret,
    priceArs: Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 25000,
    days: Number.isFinite(rawDays) && rawDays > 0 ? Math.floor(rawDays) : 30,
  };
}

export function isMercadoPagoConfigured(): boolean {
  return getMercadoPagoConfig().accessToken.length > 0;
}

export type MercadoPagoOrderCreateResponse = {
  id: string;
  status?: string;
  checkout_url: string;
};

import {
  getSubscriptionPlan,
  type SubscriptionPlanId,
} from "@/features/billing/plans";

export async function createSubscriptionOrder(input: {
  venueId: string;
  venueName: string;
  payerEmail?: string | null;
  planId?: SubscriptionPlanId;
  siteUrl?: string;
}): Promise<MercadoPagoOrderCreateResponse> {
  const { accessToken, priceArs } = getMercadoPagoConfig();
  if (!accessToken) {
    throw new Error("Mercado Pago no está configurado (falta MP_ACCESS_TOKEN).");
  }

  const plan = getSubscriptionPlan(input.planId, priceArs);
  const siteUrl = (input.siteUrl ?? env.siteUrl).replace(/\/$/, "");
  const isPublicSite =
    siteUrl.startsWith("https://") && !siteUrl.includes("localhost");

  const formattedAmount = plan.priceArs.toFixed(2);
  const title = `Timbo · Abono ${plan.name} (${input.venueName})`.slice(0, 120);

  const body: Record<string, unknown> = {
    type: "online",
    processing_mode: "manual",
    total_amount: formattedAmount,
    external_reference: `${input.venueId}_${plan.id}`,
    description: `Habilitación ${plan.name.toLowerCase()} por ${plan.days} días en Timbo`,
    items: [
      {
        external_code: `timbo-${plan.id}-${plan.days}d`,
        title,
        unit_price: formattedAmount,
        quantity: 1,
      },
    ],
    ...(input.payerEmail ? { payer: { email: input.payerEmail } } : {}),
    ...(isPublicSite
      ? {
          config: {
            online: {
              success_url: `${siteUrl}/panel/abono?pago=ok`,
              pending_url: `${siteUrl}/panel/abono?pago=pendiente`,
              failure_url: `${siteUrl}/panel/abono?pago=error`,
              auto_return: "approved",
            },
          },
        }
      : {}),
  };

  const response = await fetch(`${MP_API_BASE}/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Error al crear order en Mercado Pago (${response.status}): ${text}`,
    );
  }

  return (await response.json()) as MercadoPagoOrderCreateResponse;
}

export type MercadoPagoOrder = {
  id: string;
  type?: string;
  status: string;
  status_detail?: string;
  total_amount?: string;
  total_paid_amount?: string;
  currency_id?: string;
  external_reference?: string | null;
  transactions?: {
    payments?: Array<{
      id?: string;
      status?: string;
      status_detail?: string;
      amount?: string;
      paid_amount?: string;
    }>;
  } | null;
};

export async function getMercadoPagoOrder(
  orderId: string,
): Promise<MercadoPagoOrder | null> {
  const { accessToken } = getMercadoPagoConfig();
  if (!accessToken) return null;

  const response = await fetch(
    `${MP_API_BASE}/v1/orders/${encodeURIComponent(orderId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) return null;
  return (await response.json()) as MercadoPagoOrder;
}

export type MercadoPagoPayment = {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  currency_id?: string;
  external_reference?: string | null;
  metadata?: { venue_id?: string; days?: number } | null;
};

export async function getMercadoPagoPayment(
  paymentId: string,
): Promise<MercadoPagoPayment | null> {
  const { accessToken } = getMercadoPagoConfig();
  if (!accessToken) return null;

  const response = await fetch(
    `${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) return null;
  return (await response.json()) as MercadoPagoPayment;
}

/**
 * Verifica la firma `x-signature` enviada por Mercado Pago cuando
 * `MP_WEBHOOK_SECRET` está configurado.
 */
export function verifyMercadoPagoSignature(
  request: Request,
  dataId: string,
): boolean {
  const { webhookSecret } = getMercadoPagoConfig();
  if (!webhookSecret) return true;

  const signature = request.headers.get("x-signature");
  const requestId = request.headers.get("x-request-id") ?? "";
  if (!signature) return false;

  const parts = Object.fromEntries(
    signature.split(",").map((chunk) => {
      const [key, ...rest] = chunk.trim().split("=");
      return [key, rest.join("=")];
    }),
  );

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const candidates = [dataId.toLowerCase(), dataId];
  return candidates.some((id) => {
    const manifest = `id:${id};request-id:${requestId};ts:${ts};`;
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(manifest)
      .digest("hex");

    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(v1, "utf8");
    return (
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf)
    );
  });
}
