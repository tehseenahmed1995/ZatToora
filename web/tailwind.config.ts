import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-arabic)', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        brand: {
          25:  '#f4fbf9',
          50:  '#e8f5f1',
          100: '#c5e8de',
          200: '#9fd8ca',
          300: '#6ec4b2',
          400: '#3daf99',
          500: '#0f9b87',
          600: '#0b7d6d',
          700: '#086054',
          800: '#054338',
          900: '#02261f',
        },
        surface: '#f8fafc',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / .06), 0 1px 2px -1px rgb(0 0 0 / .04)',
        'card-hover': '0 4px 12px 0 rgb(0 0 0 / .08), 0 2px 4px -2px rgb(0 0 0 / .05)',
        'inner-soft': 'inset 0 1px 2px 0 rgb(0 0 0 / .05)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;
