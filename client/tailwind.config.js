/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Executive Corporate Blue Palette for Management Presentation
        slate: {
          50: '#f0f6ff',
          100: '#e1eeff',
          200: '#c7ddfa',
          300: '#a3c5f4',
          400: '#75a6e8',
          500: '#4e86d7',
          600: '#3267b2',
          700: '#1f4882',
          800: '#15325c', // Polished executive card border & subpanel
          900: '#0c203f', // Deep royal navy card background
          950: '#071326', // Midnight sapphire base background
        },
        industrial: {
          50: '#f0f6ff',
          100: '#e1eeff',
          200: '#c7ddfa',
          300: '#a3c5f4',
          400: '#75a6e8',
          500: '#4e86d7',
          600: '#3267b2',
          700: '#1f4882',
          800: '#15325c',
          900: '#0c203f',
          950: '#071326',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        accent: {
          orange: '#f97316',
          emerald: '#10b981',
          cyan: '#06b6d4',
          amber: '#f59e0b'
        }
      }
    },
  },
  plugins: [],
}
