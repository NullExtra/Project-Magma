/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        genting: {
          canvas: "#F4F1EA",
          surface: "#FFFFFF",
          surface_subtle: "#FAF8F3",
          ink: "#161513",
          ink_secondary: "#59564F",
          border: "#E2DDD2",
          border_strong: "#CCC5B7",
          awas: "#C81E1E",
          siaga: "#B45309",
          waspada: "#B45309",
          aman: "#15803D",
          context: "#0B6E8A",
          oled_canvas: "#000000",
          oled_surface: "#141513",
          oled_ink: "#F5F5F2",
          oled_border: "#383B35",
          oled_awas: "#FF3B30",
          oled_waspada: "#FFD60A",
          oled_aman: "#22C55E"
        }
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Segoe UI"',
          "system-ui",
          "-apple-system",
          "sans-serif"
        ],
        mono: [
          '"IBM Plex Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "monospace"
        ]
      }
    }
  },
  plugins: []
};
