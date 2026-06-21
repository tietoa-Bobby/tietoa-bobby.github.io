/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Sumi ink + washi paper + indigo (ai) - the palette of the engine,
        // pulled forward so the UI sits in the same world as the background.
        sumi: {
          900: "#0a0a0c", // near-black ground
          800: "#101016",
          700: "#16161f",
        },
        washi: "#f4f1ea", // warm paper white (matches the engine's PAPER)
        ai: "#274472", // indigo
        shu: "#c1432a", // vermilion accent
      },
      fontFamily: {
        // One characterful display face for the name; a clean sans beneath.
        display: ['"Fraunces"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      letterSpacing: {
        widest2: "0.22em",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scroll-cue": {
          "0%, 100%": { transform: "translateY(0)", opacity: "0.5" },
          "50%": { transform: "translateY(6px)", opacity: "1" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "scroll-cue": "scroll-cue 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
