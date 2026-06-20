/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1C1730",
        plum: "#3D2240",
        plumlight: "#5A3358",
        marigold: "#F2A93B",
        marigolddark: "#D88F22",
        ivory: "#FBF7F0",
        sage: "#6F9C7D",
        rose: "#D45B5B",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
