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
          primary: '#043B7E',
          hover: '#032C5F',
          light: '#E8F0FA',
          accent: '#EFBD26',
          accentDark: '#F2C744',
          bg: '#F7F9FC',
          surface: '#FFFFFF',
          text: '#111827',
          muted: '#4B5563',
          border: '#E2E8F0',
        },
      },
    },
  },
  plugins: [],
}
