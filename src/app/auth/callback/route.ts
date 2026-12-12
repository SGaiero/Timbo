import { NextResponse } from "next/server";
import { homeFor } from "@/core/auth/session";
import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

function requestedNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = requestedNext(url.searchParams.get("next"));

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL("/login", url.origin));
  }

  const supabase = await createClient();

  async function destination() {
    if (next) return next;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return "/inicio";
    const { data: profile } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", user.id)
      .maybeSingle();
    return homeFor(profile?.account_type ?? null);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(await destination(), url.origin));
    }
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as
        | "email"
        | "signup"
        | "magiclink"
        | "recovery"
        | "invite"
        | "email_change",
    });
    if (!error) {
      return NextResponse.redirect(new URL(await destination(), url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth", url.origin));
}
