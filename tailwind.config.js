/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      borderRadius: {
        // Canonical scale mirrored from --rk-r-* tokens in index.css.
        'rk-xs': '4px',
        'rk-sm': '12px',
        'rk-md': '20px',
        'rk-lg': '28px'
      }
    }
  },
  plugins: [],
};
