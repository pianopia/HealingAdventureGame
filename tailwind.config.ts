import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--ink) / <alpha-value>)",
        mist: "rgb(var(--mist) / <alpha-value>)",
        moss: "rgb(var(--moss) / <alpha-value>)",
        ember: "rgb(var(--ember) / <alpha-value>)",
        clay: "rgb(var(--clay) / <alpha-value>)",
        shell: "rgb(var(--shell) / <alpha-value>)"
      },
      boxShadow: {
        glow: "0 0 30px rgba(229, 165, 75, 0.35)",
        insetGlow: "inset 0 0 18px rgba(255, 246, 227, 0.35)"
      },
      keyframes: {
        drift: {
          "0%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(6px, -8px, 0)" },
          "100%": { transform: "translate3d(0, 0, 0)" }
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translate3d(0, 12px, 0)" },
          "100%": { opacity: "1", transform: "translate3d(0, 0, 0)" }
        },
        pulseSoft: {
          "0%": { opacity: "0.35" },
          "50%": { opacity: "0.7" },
          "100%": { opacity: "0.35" }
        }
      },
      animation: {
        drift: "drift 9s ease-in-out infinite",
        fadeUp: "fadeUp 0.6s ease-out forwards",
        pulseSoft: "pulseSoft 4s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;
