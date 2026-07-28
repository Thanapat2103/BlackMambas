import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#090909",
        card: "#141414",
        secondary: "#1D1D1D",
        border: "#2A2A2A",
        gold: {
          primary: "#C8A24C",
          light: "#E3C26E",
          dark: "#9A7B32",
          glow: "rgba(200, 162, 76, 0.25)",
        },
        status: {
          success: "#2ECC71",
          danger: "#E74C3C",
          warning: "#F39C12",
        },
        text: {
          main: "#ECECEC",
          muted: "#888888",
        },
      },
      fontFamily: {
        kanit: ["Kanit", "sans-serif"],
      },
      boxShadow: {
        "gold-glow": "0 0 20px rgba(200, 162, 76, 0.25)",
        "gold-glow-lg": "0 0 35px rgba(200, 162, 76, 0.35)",
        "card-glass": "0 8px 32px 0 rgba(0, 0, 0, 0.6)",
      },
      backgroundImage: {
        "gradient-gold": "linear-gradient(135deg, #C8A24C 0%, #E3C26E 100%)",
        "card-gradient": "linear-gradient(180deg, #1D1D1D 0%, #141414 100%)",
        "radial-glow": "radial-gradient(circle at top right, rgba(200,162,76,0.15) 0%, transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
