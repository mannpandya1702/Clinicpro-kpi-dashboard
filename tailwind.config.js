/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cp: {
          text: "#0E1630",
          muted: "#5B647A",
          border: "rgba(14,22,48,0.10)",

          blue: "#5B7CFF",
          purple: "#8B5CF6",
          pink: "#F0A6FF",
          gold: "#FFC700",

          card: "rgba(255,255,255,0.72)",
          cardSolid: "#FFFFFF",
        },
      },
      boxShadow: {
        card: "0 12px 30px rgba(14, 22, 48, 0.10)",
        soft: "0 1px 0 rgba(14,22,48,0.06)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
