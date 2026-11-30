/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fire: {
          dark: '#0f0605',
          card: '#1a0a08',
          border: '#451a14',
          red: '#dc2626',
          orange: '#ea580c',
          amber: '#f59e0b',
          gold: '#fbbf24'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
