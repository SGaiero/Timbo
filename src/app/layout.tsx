import type { Metadata, Viewport } from "next";
import { Inter, League_Spartan, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import type * as React from "react";
import { NativeDeepLink } from "@/components/layout/native-deep-link";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { SplashLoader } from "@/components/layout/splash-loader";
import { SwRegister } from "@/components/layout/sw-register";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

const spartan = League_Spartan({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  variable: "--font-spartan",
});

export const metadata: Metadata = {
  title: {
    default: "Timbo. · Fútbol amateur, sin vueltas",
    template: "%s · Timbo.",
  },
  description:
    "Reservá canchas, armá tu equipo y encontrá rival en Argentina. Fútbol amateur, noche de cancha.",
  applicationName: "Timbo.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Timbo.",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#10141d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

const themeScript = `(function(){try{var t=localStorage.getItem("timbo-theme");var isLight=t==="light";if(isLight){document.documentElement.dataset.theme="light"}if(window.TimboNative&&typeof window.TimboNative.setTheme==="function"){window.TimboNative.setTheme(isLight)}if(window.TimboNative&&typeof window.TimboNative.hideSplash==="function"){document.documentElement.dataset.splash="0"}else if(sessionStorage.getItem("timbo-splash-seen")==="1"){document.documentElement.dataset.splash="0"}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${jakarta.variable} ${spartan.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <SplashLoader />
        <SwRegister />
        <NativeDeepLink />
        {children}
      </body>
    </html>
  );
}
