"use client";

import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "dark" | "light";

function syncNativeTheme(next: Theme) {
  const isLight = next === "light";
  try {
    const win = window as Window & {
      TimboNative?: { setTheme?: (light: boolean) => void };
      webkit?: {
        messageHandlers?: {
          timboTheme?: { postMessage?: (light: boolean) => void };
        };
      };
    };
    win.TimboNative?.setTheme?.(isLight);
    win.webkit?.messageHandlers?.timboTheme?.postMessage?.(isLight);

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({
        style: isLight ? Style.Light : Style.Dark,
      }).catch(() => {});
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isLight ? "#f8fafc" : "#10141d");
    }
  } catch {
    // Ignorar fuera de Capacitor / DOM.
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const stored = window.localStorage.getItem("timbo-theme");
    const resolved: Theme = stored === "light" ? "light" : "dark";
    setTheme(resolved);
    if (resolved === "light") {
      document.documentElement.dataset.theme = "light";
    } else {
      delete document.documentElement.dataset.theme;
    }
    syncNativeTheme(resolved);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") {
      document.documentElement.dataset.theme = "light";
    } else {
      delete document.documentElement.dataset.theme;
    }
    window.localStorage.setItem("timbo-theme", next);
    syncNativeTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      className="grid size-7 place-items-center rounded-full border border-line bg-surface text-foreground-secondary transition-colors hover:bg-surface-raised"
    >
      {theme === "dark" ? (
        <Sun className="size-3" aria-hidden />
      ) : (
        <Moon className="size-3" aria-hidden />
      )}
    </button>
  );
}
