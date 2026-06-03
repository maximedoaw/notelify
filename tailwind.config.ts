import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content:  ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        amber: {
          50: '#FFF8F0', 100: '#FDECD8', 200: '#FAD4A8',
          400: '#E8842A', 500: '#C96A18', 700: '#7A3A08',
        },
        sage: {
          50: '#F2F6F2', 100: '#DDE9DC', 300: '#8FB88D',
          500: '#4A7A47', 700: '#2D4E2B',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
