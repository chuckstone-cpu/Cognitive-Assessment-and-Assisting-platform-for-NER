import type { Config } from "tailwindcss";

// Colour, radius and shadow tokens from 01_BUILD_SPEC section 6.1 are mapped here in task A2.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-latin)", "var(--font-as)"],
      },
    },
  },
  plugins: [],
} satisfies Config;
