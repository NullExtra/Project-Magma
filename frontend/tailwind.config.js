/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        genting: {
          canvas: "#F7F7F5",
          surface: "#FFFFFF",
          surface_subtle: "#F1F0EC",
          ink: "#141413",
          ink_secondary: "#5C5C57",
          border: "#E6E5E0",
          border_strong: "#CFCDC6",
          awas: "#C81E1E",
          siaga: "#B45309",
          waspada: "#B45309",
          aman: "#15803D",
          context: "#141413",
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
