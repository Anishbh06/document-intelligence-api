import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 1px 2px rgba(60, 45, 20, 0.06), 0 8px 24px rgba(60, 45, 20, 0.07)",
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
      colors: {
        bg: "#f6f1e7",
        bg2: "#efe8d8",
        card: "#fffdf8",
        line: "#e2d8c3",
        ink: "#2b2622",
        mute: "#7a6f60",
        accent: "#4f46e5",
        onacc: "#ffffff",
        ok: "#2f855a",
        warn: "#b7791f",
        bad: "#c0392b",
      },
    },
  },
  plugins: [],
};

export default config;
