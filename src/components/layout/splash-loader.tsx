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
      <div className="relative flex items-end select-none">
        <svg
          width="75"
          height="80"
          viewBox="0 0 75 80"
          fill="currentColor"
          aria-hidden="true"
          className="timbo-splash-t text-foreground"
        >
          <rect x="0" y="0" width="75" height="17.44" />
          <rect x="27.75" y="17.44" width="19.5" height="62.56" />
        </svg>
        <span className="timbo-splash-ball -ml-[10px] inline-block size-[20px] rounded-full bg-foreground" />
      </div>
    </div>
  );
}
