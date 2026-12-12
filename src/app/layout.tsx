import type { Metadata, Viewport } from "next";
import type * as React from "react";
import { SwRegister } from "@/components/layout/sw-register";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Timbo · Fútbol amateur, sin vueltas",
    template: "%s · Timbo",
  },
  description:
    "Reservá canchas, armá tu equipo y encontrá rival en Argentina. Fútbol amateur, noche de cancha.",
  applicationName: "Timbo",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Timbo",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#070807",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `(function(){try{var t=localStorage.getItem("timbo-theme");if(t==="light"){document.documentElement.dataset.theme="light"}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SwRegister />
        {children}
      </body>
    </html>
  );
}
