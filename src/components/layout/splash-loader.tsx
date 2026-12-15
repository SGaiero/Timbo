"use client";

import { useEffect, useState } from "react";

const SPLASH_KEY = "timbo-splash-seen";
const SPLASH_DURATION_MS = 2400;
const FADE_DURATION_MS = 300;

export function SplashLoader() {
  const [phase, setPhase] = useState<"playing" | "fading" | "done">("playing");

  useEffect(() => {
    try {
      const win = window as Window & {
        TimboNative?: { hideSplash?: () => void };
      };
      if (typeof win.TimboNative?.hideSplash === "function") {
        // En la app nativa (iOS/Android) la animación ya corrió desde el primer frame;
        // al terminar de cargar la web la desvanecemos sin repetir una segunda animación.
        window.sessionStorage.setItem(SPLASH_KEY, "1");
        win.TimboNative.hideSplash();
        setPhase("done");
        return;
      }

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (
        reduced ||
        document.documentElement.dataset.splash === "0" ||
        window.sessionStorage.getItem(SPLASH_KEY) === "1"
      ) {
        setPhase("done");
        return;
      }

      window.sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // Ignorar si sessionStorage no está disponible.
    }

    const fadeTimer = window.setTimeout(() => {
      setPhase("fading");
    }, SPLASH_DURATION_MS);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, SPLASH_DURATION_MS + FADE_DURATION_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      id="timbo-splash"
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-300 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="relative flex items-baseline select-none">
        <span className="timbo-splash-t font-logo text-[116px] font-bold leading-none tracking-[-0.04em] text-foreground">
          T
        </span>
        <span className="timbo-splash-ball -ml-[6px] inline-block size-[20px] rounded-full bg-foreground" />
      </div>
    </div>
  );
}
