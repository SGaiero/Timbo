import { NextResponse } from "next/server";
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
  const venueId = url.searchParams.get("venueId") ?? "";

  if (!UUID_RE.test(venueId)) {
    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=error&reason=complejo_invalido", url.origin),
    );
  }

  if (!isMercadoPagoOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/panel/configuracion?mp=error&reason=oauth_no_configurado", url.origin),
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      new URL("/login?next=/panel/configuracion", url.origin),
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
      new URL("/panel/configuracion?mp=error&reason=sin_permisos", url.origin),
    );
  }

  const authUrl = buildMercadoPagoOAuthUrl(venueId, url.origin);
  return NextResponse.redirect(authUrl);
}
