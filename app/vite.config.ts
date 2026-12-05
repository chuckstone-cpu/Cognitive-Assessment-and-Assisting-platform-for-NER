/// <reference types="vitest/config" />
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * Recorded prompts (task C4): which <key>.mp3 files exist in public/packs/<pack>/audio/, as the module
 * "virtual:audio-clips" ({ [packId]: keys[] }). So speak() knows about a recording without fetching anything,
 * and a dropped-in file is picked up at the next dev-server start or build.
 */
function audioClips(): Plugin {
  const id = "virtual:audio-clips";
  const resolved = `\0${id}`;
  const packsDir = fileURLToPath(new URL("./public/packs", import.meta.url));
  const scan = () => {
    const out: Record<string, string[]> = {};
    for (const pack of fs.existsSync(packsDir) ? fs.readdirSync(packsDir) : []) {
      const dir = path.join(packsDir, pack, "audio");
      out[pack] = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".mp3")).map((f) => decodeURIComponent(f.slice(0, -4))).sort() : [];
    }
    return out;
  };
  return {
    name: "xoworoni-audio-clips",
    resolveId: (source) => (source === id ? resolved : null),
    load: (source) => (source === resolved ? `export default ${JSON.stringify(scan())};` : null),
  };
}
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    audioClips(),
    // Offline use (01_BUILD_SPEC sections 3 and 4): the app shell, fonts and every pack photograph are
    // precached on first load, so the whole demo works with the network off afterwards.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["icons/app-mark.svg"],
      manifest: {
        name: "Xoworoni",
        short_name: "Xoworoni",
        description: "Cognitive games and memory support for older adults (SIH26003 prototype).",
        lang: "as",
        start_url: "/",
        display: "standalone",
        background_color: "#FBF7EF",
        theme_color: "#B3191F",
        icons: [{ src: "/icons/app-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff,woff2,wasm,task,mp3}"],
        // The largest pack photograph is about 1.1 MB.
        // The pose model runtime (about 11 MB) and model (about 6 MB) are cached too, for offline use (task B5).
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Pack source content (manifests) lives outside app/, in <repo>/content.
      "@content": fileURLToPath(new URL("../content", import.meta.url)),
    },
  },
  server: { fs: { allow: [".."] } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
