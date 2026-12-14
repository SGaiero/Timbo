import { NextResponse } from "next/server";
import { getRequestSiteUrl } from "@/core/config/site-url";
import {
  buildMercadoPagoOAuthUrl,
  isMercadoPagoOAuthConfigured,
} from "@/features/billing/booking-mercadopago";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = await getRequestSiteUrl();
  const venueId = url.searchParams.get("venueId") ?? "";

  if (!UUID_RE.test(venueId)) {
    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=error&reason=complejo_invalido", origin),
    );
  }

  if (!isMercadoPagoOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=error&reason=oauth_no_configurado", origin),
    );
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
    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=error&reason=sin_permisos", origin),
    );
  }

  const authUrl = buildMercadoPagoOAuthUrl(venueId, origin);
  return NextResponse.redirect(authUrl);
}
