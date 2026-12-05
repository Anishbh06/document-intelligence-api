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
        soft: "0 1px 0 rgba(255,255,255,.04) inset, 0 8px 24px rgba(0,0,0,.35)",
      },
      colors: {
        bg: "#0f1318",
        bg2: "#0c1015",
        card: "#171d25",
        line: "#273140",
        ink: "#e6ebf1",
        mute: "#93a0b1",
        accent: "#5aa9ff",
        onacc: "#07121f",
        ok: "#4cc38a",
        warn: "#e5b84c",
        bad: "#ff7a7a",
      },
    },
  },
  plugins: [],
};

export default config;
