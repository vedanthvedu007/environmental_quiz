/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        /* new design tokens */
        night: { DEFAULT: "#060A08", 2: "#0B120E", 3: "#111B15", line: "#1E2D24" },
        leaf: { DEFAULT: "#5BE585", dim: "#2E8B57" },
        bone: { DEFAULT: "#E8EFE5", dim: "#9DB0A2", faint: "#74897B" },
        ember: "#F2A154",
        clay: "#F0735A",
        /* legacy tokens, kept so pages not yet redesigned still render */
        forest: {
          50: "#eafaf1", 100: "#c8f0da", 200: "#94e0b6", 300: "#5ecb90", 400: "#34ad6f",
          500: "#1f8f58", 600: "#177047", 700: "#14573a", 800: "#123f2d", 900: "#0F3D2E", 950: "#082018",
        },
        lime: { 400: "#4ADE80", 500: "#22c55e" },
        surface: { DEFAULT: "#131A17", light: "#1A2420", border: "#233029" },
        ink: { DEFAULT: "#E8F5EC", muted: "#8BA396", faint: "#5C7268" },
      },
      fontFamily: {
        sans: ["Hanken Grotesk", "system-ui", "sans-serif"],
        display: ["Unbounded", "Hanken Grotesk", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 24px -4px rgba(0,0,0,0.4)",
        card: "0 2px 16px -2px rgba(0,0,0,0.3)",
        glow: "0 0 24px -4px rgba(74,222,128,0.35)",
      },
      keyframes: {
        draw: { from: { strokeDashoffset: "1" }, to: { strokeDashoffset: "0" } },
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0)" },
          "50%": { transform: "translate3d(-28px,14px,0)" },
        },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
      },
      animation: {
        draw: "draw 2.8s cubic-bezier(.22,.8,.2,1) forwards",
        drift: "drift 28s ease-in-out infinite",
        marquee: "marquee 70s linear infinite",
      },
    },
  },
  plugins: [],
};