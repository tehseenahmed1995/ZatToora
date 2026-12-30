import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

/**
 * Arabic-first design system. Spacing utilities used across the app are
 * LOGICAL (ms/me/ps/pe/start/end) so one stylesheet serves RTL and LTR.
 * Physical left/right utilities are banned by convention (blueprint 14).
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-arabic)', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        brand: {
          50: '#f0f7f4',
          500: '#0f766e',
          600: '#0b5d56',
          700: '#08443f',
        },
      },
    },
  },
  plugins: [],
};

export default config;
