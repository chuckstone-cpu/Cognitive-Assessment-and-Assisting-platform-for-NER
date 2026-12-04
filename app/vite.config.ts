/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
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
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff,woff2,wasm,task}"],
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
