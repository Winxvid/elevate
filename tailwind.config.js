/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./navbar.html",
    "./footer.html",
    "./navbar.js",
    "./dark-mode.js",
  ],
  safelist: [
    "block",
    "text-purple-400",
    "text-purple-500",
    "opacity-0",
    "opacity-50",
    "translate-y-8",
    "z-[10000]",
    "z-[900]",
    "relative",
    "z-10",
    "flex",
    "items-center",
    "justify-center",
    "gap-2",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
