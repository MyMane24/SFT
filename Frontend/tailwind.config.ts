/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          600: '#437ac0',
          50: '#eff6ff',
        },
        orange: {
          50: '#fff7f3',
          100: '#ffe0cc',
          500: '#ff7f50',
          600: '#ff6817',
        },
      },
      animation: {
        spin: 'spin 1s linear infinite',
      },
    },
  },
  plugins: [],
}
