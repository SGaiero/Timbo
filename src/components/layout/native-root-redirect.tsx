"use client";

import { Capacitor } from "@capacitor/core";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function NativeRootRedirect() {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    document.cookie =
      "timbo_native=1; path=/; max-age=2592000; SameSite=Lax";
    router.replace("/login");
  }, [router]);

  return null;
}
