/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "node_modules/flowbite-react/lib/esm/**/*.js"
  ],
  // IMPORTANTE: Desactivar modo oscuro
  darkMode: false, // Esto previene que Flowbite active modo oscuro
  
  theme: {
    extend: {},
  },
  plugins: [
    require('flowbite/plugin')
  ],
}