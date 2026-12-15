"use client";

import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function PushRegister() {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const platform = Capacitor.getPlatform();
    if (platform !== "android" && platform !== "ios") return;

    let active = true;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    async function setup() {
      try {
        let perm = await PushNotifications.checkPermissions();
        if (perm.receive === "prompt") {
          perm = await PushNotifications.requestPermissions();
        }
        if (perm.receive !== "granted" || !active) return;

        const regHandle = await PushNotifications.addListener(
          "registration",
          async (token) => {
            if (!token.value) return;
            await fetch("/api/notifications/push-token", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token: token.value,
                platform,
              }),
            }).catch(() => {});
          },
        );
        handles.push(regHandle);

        const actionHandle = await PushNotifications.addListener(
          "pushNotificationActionPerformed",
          (action) => {
            const href = action.notification.data?.href;
            if (typeof href === "string" && href.startsWith("/")) {
              router.push(href);
            }
          },
        );
        handles.push(actionHandle);

        await PushNotifications.register();
      } catch {
        // Ignorar si Firebase / APNs aún no está configurado en el binario.
      }
    }

    void setup();

    return () => {
      active = false;
      for (const h of handles) {
        void h.remove();
      }
    };
  }, [router]);

  return null;
}
