import { NextResponse } from "next/server";
import { getRequestSiteUrl } from "@/core/config/site-url";
import {
  exchangeMercadoPagoOAuthCode,
  getOAuthRedirectUri,
  verifyMercadoPagoAccessToken,
  verifyOAuthState,
} from "@/features/billing/booking-mercadopago";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = await getRequestSiteUrl();
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");

  const failRedirect = (reason: string) =>
    NextResponse.redirect(
      new URL(`/panel/configuracion?mp=error&reason=${reason}`, origin),
    );

  if (errorParam || !code || !state) {
    return failRedirect("autorizacion_cancelada");
  }

  const venueId = verifyOAuthState(state);
  if (!venueId) {
    return failRedirect("estado_invalido");
  }

  if (!getServiceRoleKey()) {
    return failRedirect("sin_service_key");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      new URL("/login?next=/panel/configuracion", origin),
    );
  }

  const { data: staff } = await supabase
    .from("venue_staff")
    .select("staff_role")
    .eq("venue_id", venueId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!staff) {
    return failRedirect("sin_permisos");
  }

  try {
    const tokenData = await exchangeMercadoPagoOAuthCode(
      code,
      getOAuthRedirectUri(origin),
    );

    const mpUser = await verifyMercadoPagoAccessToken(tokenData.access_token);
    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : null;

    const admin = createAdminClient();
    const { error: upsertError } = await admin
      .from("venue_mercadopago_accounts")
      .upsert(
        {
          venue_id: venueId,
          connection_type: "oauth",
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token ?? null,
          public_key: tokenData.public_key ?? null,
          mp_user_id: mpUser?.id
            ? String(mpUser.id)
            : tokenData.user_id
              ? String(tokenData.user_id)
              : null,
          mp_nickname: mpUser?.nickname ?? null,
          mp_email: mpUser?.email ?? null,
          expires_at: expiresAt,
        },
        { onConflict: "venue_id" },
      );

    if (upsertError) {
      console.error("[mp-oauth-callback] upsert error:", upsertError.message);
      return failRedirect("error_guardando");
    }

    await admin
      .from("venues")
      .update({ mp_connected: true })
      .eq("id", venueId);

    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=ok", origin),
    );
  } catch (error) {
    console.error("[mp-oauth-callback] error:", error);
    return failRedirect("error_vinculando");
  }
}
