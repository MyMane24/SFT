/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F8FDFE',
          100: '#F0F9FC',
          200: '#E0F3F9',
          300: '#C0E7F3',
          white: '#F8FDFE',
        },
        blue: {
          50: '#EBF3FA',
          100: '#D6E7F5',
          200: '#ADCFF0',
          300: '#74AEE3',
          400: '#4B95D5',
          500: '#367EC1',
          600: '#2A65A0',
          700: '#235282',
          800: '#1F456B',
          900: '#1D3A5A',
        },
        orange: {
          50: '#FFF4ED',
          100: '#FFE6D5',
          200: '#FFC9AA',
          300: '#FFA375',
          400: '#FF8045',
          500: '#F76A25',
          600: '#E5511A',
          700: '#BE3F16',
          800: '#973316',
          900: '#7A2D15',
        },
      },
      animation: {
        spin: 'spin 1s linear infinite',
      },
    },
  },
  plugins: [],
}
