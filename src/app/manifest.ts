import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Timbo. · Fútbol amateur",
    short_name: "Timbo.",
    description:
      "Reservá canchas, armá tu equipo y encontrá rival en Argentina.",
    start_url: "/inicio",
    display: "standalone",
    orientation: "portrait",
    background_color: "#10141d",
    theme_color: "#10141d",
    lang: "es-AR",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
