import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ?? "https://timbo-xi.vercel.app";

const config: CapacitorConfig = {
  appId: "ar.com.timbo.app",
  appName: "Timbo.",
  webDir: "public",
  backgroundColor: "#10141d",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
  },
  ios: {
    contentInset: "never",
  },
  plugins: {
    StatusBar: {
      style: "DARK",
      backgroundColor: "#10141d",
    },
  },
};

export default config;
