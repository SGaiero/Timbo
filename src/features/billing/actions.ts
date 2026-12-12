"use server";

import { err, ok, type Result } from "@/core/result/result";
import {
  createSubscriptionOrder,
  isMercadoPagoConfigured,
} from "@/features/billing/mercadopago";
import { createClient } from "@/lib/supabase/server";

export async function createVenueSubscriptionCheckout(
  venueId: string,
): Promise<Result<{ checkoutUrl: string }>> {
  if (!venueId) return err("Complejo inválido.");
  if (!isMercadoPagoConfigured()) {
    return err(
      "Mercado Pago todavía no está configurado en el servidor (falta MP_ACCESS_TOKEN).",
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: staff } = await supabase
    .from("venue_staff")
    .select("venue_id")
    .eq("venue_id", venueId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!staff) return err("No tenés permisos sobre este complejo.");

  const { data: venue } = await supabase
    .from("venues")
    .select("id,name")
    .eq("id", venueId)
    .maybeSingle();

  if (!venue) return err("No encontramos el complejo.");

  try {
    const order = await createSubscriptionOrder({
      venueId: venue.id,
      venueName: venue.name,
      payerEmail: user.email ?? null,
    });
    return ok({ checkoutUrl: order.checkout_url });
  } catch (error) {
    console.error("[billing] Error creando order MP:", error);
    return err("No pudimos iniciar el checkout de Mercado Pago. Probá de nuevo.");
  }
}
