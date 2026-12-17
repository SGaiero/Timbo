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
        if (platform === "android") {
          await PushNotifications.createChannel({
            id: "default",
            name: "Timbo",
            description: "Notificaciones de partidos, reservas e invitaciones",
            importance: 4,
            visibility: 1,
            sound: "default",
            vibration: true,
          }).catch(() => {});
        }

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

        const regErrHandle = await PushNotifications.addListener(
          "registrationError",
          (err) => {
            console.warn("[PushRegister] Error de registro:", err.error);
          },
        );
        handles.push(regErrHandle);

        const recvHandle = await PushNotifications.addListener(
          "pushNotificationReceived",
          () => {
            router.refresh();
          },
        );
        handles.push(recvHandle);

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
      } catch (err) {
        console.warn("[PushRegister] No se pudo inicializar push:", err);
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
