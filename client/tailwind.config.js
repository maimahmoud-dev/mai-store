/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1b1917',
        cream: '#faf6ef',
        sand: '#efe7da',
        clay: '#b4653f',
        forest: '#1f4d3f',
        gold: '#c9a227'
      },
      fontFamily: {
        sans: ['Cairo', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Tajawal', 'Cairo', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        card: '0 1px 2px rgba(27,25,23,.04), 0 12px 32px -18px rgba(27,25,23,.25)'
      }
    }
  },
  plugins: []
};
