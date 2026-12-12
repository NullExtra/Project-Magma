import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "icon.svg",
        "assets/geo_relief_backdrop.svg",
        "assets/geo_relief_dark.svg"
      ],
      manifest: {
        name: "GENTING — Navigasi Geologi Siaga",
        short_name: "GENTING",
        description: "Panduan siaga bencana geologi dan rute evakuasi offline-first berbasis data resmi PVMBG",
        theme_color: "#141413",
        background_color: "#F7F7F5",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        runtimeCaching: [
          {
            // Hanya cache aset statis lokal; dilarang melakukan bulk caching tile WMS PVMBG
            urlPattern: ({ url }) =>
              url.origin === self.location.origin && url.pathname.startsWith("/assets/"),
            handler: "CacheFirst",
            options: {
              cacheName: "genting_static_assets"
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173
  }
});
