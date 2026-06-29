import type { Config } from "tailwindcss";

// Design tokens curated via the ui-ux-pro-max skill:
//   • Modern Dark / Cinema style (premium AI-tool aesthetic)
//   • Inter for body + display (workhorse, broad weights)
//   • Subtle indigo accent with a soft glow
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Inter Tight", "Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "serif"], // brand wordmark only
      },
      colors: {
        bg: {
          deep: "#050506",
          base: "#0a0a0c",
          elevated: "#0f1115",
        },
        surface: "rgba(255, 255, 255, 0.04)",
        fg: {
          DEFAULT: "#ededef",
          muted: "#8a8f98",
          faint: "#5d6068",
        },
        accent: {
          DEFAULT: "#7c7bff",
          hover: "#6968ff",
          glow: "rgba(124, 123, 255, 0.22)",
        },
        line: {
          DEFAULT: "rgba(255, 255, 255, 0.08)",
          strong: "rgba(255, 255, 255, 0.12)",
        },
      },
      borderRadius: {
        DEFAULT: "14px",
        lg: "22px",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      boxShadow: {
        accent: "0 0 0 1px rgba(124,123,255,0.4), 0 8px 32px -8px rgba(124,123,255,0.35)",
        elevated: "0 24px 48px -24px rgba(0, 0, 0, 0.6)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        glow: {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.85" },
        },
      },
      animation: {
        "fade-up": "fade-up 600ms cubic-bezier(0.16,1,0.3,1) both",
        glow: "glow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
