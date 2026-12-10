import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Acceso directo para desarrollo: entra con el usuario demo sin depender del
 * envío de emails (el SMTP integrado de Supabase tiene un límite muy bajo).
 * En producción la ruta no existe.
 */
const DEMO_EMAIL = process.env.DEMO_EMAIL?.trim();
const DEMO_PASSWORD = process.env.DEMO_PASSWORD?.trim();

export async function GET(request: Request) {
  // Sin credenciales configuradas (o en producción) la ruta no existe.
  if (process.env.NODE_ENV === "production" || !DEMO_EMAIL || !DEMO_PASSWORD) {
    return new NextResponse("Not found", { status: 404 });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  const url = new URL(error ? "/login" : "/inicio", request.url);
  if (error) url.searchParams.set("error", "demo");
  return NextResponse.redirect(url);
}
