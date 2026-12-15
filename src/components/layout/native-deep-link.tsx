"use client";

import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function buildAppDeepLink(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  params.delete("app");
  const qs = params.toString();
  const cleanPath = pathname.replace(/^\/+/, "");
  return `timbo://${cleanPath}${qs ? `?${qs}` : ""}`;
}

export function NativeDeepLink() {
  const router = useRouter();
  const [returnHref, setReturnHref] = useState<string | null>(null);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      document.cookie =
        "timbo_native=1; path=/; max-age=2592000; SameSite=Lax";

      const handle = App.addListener("appUrlOpen", ({ url }) => {
        if (!url.startsWith("timbo://")) return;
        const rest = url.slice("timbo://".length);
        const target = rest.startsWith("/") ? rest : `/${rest}`;
        router.push(target);
        router.refresh();
      });

      return () => {
        void handle.then((listener) => listener.remove());
      };
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("app") === "1") {
      const deepLink = buildAppDeepLink(
        window.location.pathname,
        window.location.search,
      );
      setReturnHref(deepLink);
      window.location.href = deepLink;
    }
  }, [router]);

  if (!returnHref) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <a
        href={returnHref}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-semibold text-accent-contrast shadow-float"
      >
        Volver a Timbo
      </a>
    </div>
  );
}
