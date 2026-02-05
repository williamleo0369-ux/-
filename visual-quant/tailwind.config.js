/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#0EA5E9", hover: "#38BDF8", active: "#0284C7" },
        page: "#0F172A",
        dark: "#020617",
        glass: {
          heavy: "rgba(30, 41, 59, 0.70)",
          medium: "rgba(30, 41, 59, 0.50)",
          light: "rgba(51, 65, 85, 0.40)",
          border: "rgba(255, 255, 255, 0.10)"
        },
        bull: "#10B981",
        bear: "#EF4444",
        muted: "#64748B",
        secondary: "#94A3B8"
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], mono: ["JetBrains Mono", "monospace"] },
      borderRadius: { xl: "24px", md: "12px" },
      boxShadow: { glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)", glow: "0 0 20px 0 rgba(14, 165, 233, 0.3)" },
    },
  },
  plugins: [],
}
