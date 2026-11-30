import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0c0a08',
        ivory: '#efe8dc',
        // Gold leaf: the single accent colour.
        gilt: {
          50: '#faf5ea',
          100: '#f2e6c9',
          200: '#e6cf98',
          300: '#d9b874',
          400: '#c9a45c',
          500: '#b08a43',
          600: '#8c6b33',
          700: '#6b5128',
          800: '#4a381d',
          900: '#2e2313',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [typography],
};

export default config;
