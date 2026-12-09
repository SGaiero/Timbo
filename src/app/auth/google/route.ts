import { NextResponse } from "next/server";
import { env, isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/lib/supabase/server";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/inicio";
}

async function googleProviderEnabled() {
  try {
    const response = await fetch(`${env.supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: env.supabaseAnonKey },
      cache: "no-store",
    });
    if (!response.ok) return true;
    const settings = (await response.json()) as {
      external?: { google?: boolean };
    };
    return settings.external?.google !== false;
  } catch {
    return true;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL("/login?error=config", url.origin));
  }

  if (!(await googleProviderEnabled())) {
    return NextResponse.redirect(new URL("/login?error=google", url.origin));
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${url.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(new URL("/login?error=google", url.origin));
  }

  return NextResponse.redirect(data.url);
}
