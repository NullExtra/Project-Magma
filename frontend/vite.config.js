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
        "assets/geo_relief_dark.svg",
        "assets/hero_volcano_scenery.svg",
        "assets/page_backdrop_brush.webp",
        "assets/hero_scenery_brush.webp",
        "assets/banner_posko_brush.webp",
        "assets/banner_sebar_brush.webp",
        "assets/banner_analitik_brush.webp",
        "assets/step_01_zone_brush.webp",
        "assets/step_02_offline_brush.webp",
        "assets/step_03_emergency_brush.webp",
        "assets/icon_map_brush.webp",
        "assets/icon_genting_brush.webp",
        "assets/icon_family_brush.webp",
        "assets/icon_share_brush.webp",
        "assets/card_bg_map_brush.webp",
        "assets/card_bg_genting_brush.webp",
        "assets/card_bg_family_brush.webp",
        "assets/card_bg_share_brush.webp"
      ],
      manifest: {
        name: "GENTING — Navigasi Geologi Siaga",
        short_name: "GENTING",
        description: "Panduan siaga bencana geologi dan rute evakuasi offline-first berbasis data resmi PVMBG",
        theme_color: "#161513",
        background_color: "#F5F3ED",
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
        globPatterns: ["**/*.{js,css,html,svg,png,webp,woff2}"],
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
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true
      }
    }
  }
});
