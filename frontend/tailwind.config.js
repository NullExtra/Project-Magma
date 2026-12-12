/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        genting: {
          canvas: "#F6F5F0",
          surface: "#FFFFFF",
          surface_subtle: "#EFEDE6",
          ink: "#121311",
          ink_secondary: "#3D403A",
          border: "#D4D0C5",
          border_strong: "#9E9A8E",
          awas: "#C81E1E",
          siaga: "#D95300",
          waspada: "#EAB308",
          aman: "#0F764A",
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
          '"IBM Plex Sans"',
          '"Segoe UI"',
          "system-ui",
          "-apple-system",
          "sans-serif"
        ],
        mono: [
          '"JetBrains Mono"',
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
