import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['var(--font-inter)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef4fb',
          100: '#dbe2ef',
          200: '#b8cce4',
          500: '#3f72af',
          600: '#2d5a8a',
          700: '#112d4e',
        },
        trust: {
          50: '#ecfeff',
          100: '#cffafe',
          500: '#0891b2',
          600: '#0e7490',
        },
        ink: {
          950: '#07111e',
          900: '#0a1b30',
          800: '#112d4e',
          600: '#334155',
          500: '#5c6b7f',
          400: '#5e6d80',
        },
        surface: {
          50: '#f9f7f7',
          100: '#f1f5f9',
          200: '#dbe2ef',
        },
      },
    },
  },
  plugins: [],
};

export default config;
