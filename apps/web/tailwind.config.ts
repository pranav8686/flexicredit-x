import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: "var(--fc-primary)",
        "forest-hover": "var(--fc-primary-hover)",
        jade: "var(--fc-accent)",
        sage: "var(--fc-sand)",
        "sage-soft": "var(--fc-surface-muted)",
        ivory: "var(--fc-bg)",
        "ivory-muted": "var(--fc-surface-muted)",
        surface: "var(--fc-surface)",
        sand: "var(--fc-sand)",
        champagne: "var(--fc-sand)",
        ink: "var(--fc-ink)",
        graphite: "var(--fc-ink)",
        stone: "var(--fc-muted)",
        hairline: "var(--fc-border)",
        "on-primary": "var(--fc-on-primary)",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "var(--font-devanagari)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "var(--font-devanagari)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
