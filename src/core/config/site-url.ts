import { headers } from "next/headers";
import { env } from "@/core/config/env";

/**
 * Resuelve el origen público de la request actual (respetando proxies/túneles
 * como Vercel, ngrok o cloudflared) y cae en `env.siteUrl` si no hay headers.
 */
export async function getRequestSiteUrl(): Promise<string> {
  try {
    const h = await headers();
    const rawHost = h.get("x-forwarded-host") || h.get("host");
    if (rawHost) {
      const host = rawHost.split(",")[0]?.trim();
      if (host) {
        const rawProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
        const proto =
          rawProto ||
          (host.startsWith("localhost") || host.startsWith("127.0.0.1")
            ? "http"
            : "https");
        return `${proto}://${host}`;
      }
    }
  } catch {
    // Fuera de un request context (ej. build o script)
  }
  return env.siteUrl.replace(/\/$/, "");
}
