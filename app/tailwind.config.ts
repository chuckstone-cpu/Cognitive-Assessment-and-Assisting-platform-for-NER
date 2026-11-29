import type { Config } from "tailwindcss";

// Mirrors app/src/design/tokens.css (01_BUILD_SPEC section 6.1).
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "var(--c-primary)", ink: "var(--c-primary-ink)" },
        surface: "var(--c-surface)",
        card: "var(--c-card)",
        line: "var(--c-line)",
        accent: { DEFAULT: "var(--c-accent)", soft: "var(--c-accent-soft)" },
        positive: { DEFAULT: "var(--c-positive)", soft: "var(--c-positive-soft)" },
        info: { DEFAULT: "var(--c-info)", soft: "var(--c-info-soft)" },
        warn: { DEFAULT: "var(--c-warn)", soft: "var(--c-warn-soft)" },
        ink: { DEFAULT: "var(--c-ink)", soft: "var(--c-ink-soft)" },
      },
      borderRadius: { small: "var(--radius-s)", medium: "var(--radius-m)", large: "var(--radius-l)" },
      boxShadow: { card: "var(--shadow-card)" },
      fontFamily: {
        sans: ["var(--font-latin)", "var(--font-as)"],
      },
    },
  },
  plugins: [],
} satisfies Config;
