/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: '#1DBEFC',
        cta: '#FF6B35',
        green: '#1D9E75',
        purple: '#534AB7',
        muted: '#888780',
        bg: '#0F1923',
        surface: '#111B26',
      },
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        dm: ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
