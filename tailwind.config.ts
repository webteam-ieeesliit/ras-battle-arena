import type { Config } from "tailwindcss";

// Arena Fire palette — see src/styles/tokens.css for the raw custom properties.
const config: Config = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        charcoal: "#14161C",
        abyss: "#0B0C10",
        steel: "#2B2F3A",
        orange: "#FF6B1A",
        amber: "#FFB400",
        "off-white": "#F5F5F2",
        "ieee-blue": "#00629B",
        "light-grey": "#C9CCD3",
        "muted-grey": "#8A8F9A",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        hero: ["var(--font-hero)", "sans-serif"],
        title: ["var(--font-title)", "var(--font-display)", "sans-serif"],
      },
      // StarBorder uses -z-1 and outline-offset-3, which Tailwind 3 lacks.
      zIndex: { 1: "1" },
      outlineOffset: { 3: "3px" },
      maxWidth: {
        shell: "1240px",
      },
      animation: {
        marquee: "marquee 40s linear infinite",
      },
      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
