import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15182B",
        paper: "#F5F6FB",
        night: "#0B1020",
        panel: "#151C30",
        steel: "#66718A",
        wax: "#91E5C5",
        coral: "#FB9079",
        iris: "#9184F6",
        sky: "#70C7E8",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
