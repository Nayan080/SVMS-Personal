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
          50: 'hsl(var(--brand-orange-50-hsl) / <alpha-value>)',
          100: 'hsl(var(--brand-orange-100-hsl) / <alpha-value>)',
          200: 'hsl(var(--brand-orange-200-hsl) / <alpha-value>)',
          500: 'hsl(var(--brand-orange-hsl) / <alpha-value>)',
          600: 'hsl(var(--brand-orange-hsl) / <alpha-value>)',
          700: 'hsl(var(--brand-orange-hsl) / <alpha-value>)',
        },
        trust: {
          50: '#eef4ff',
          100: '#dce8ff',
          500: '#1a6aff',
          600: '#1251cc',
        },
        ink: {
          950: '#0a0a0c',
          900: '#161618',
          800: '#2a2829',
          600: '#535053',
          500: '#64646c',
          400: '#697586',
        },
        surface: {
          50: '#f7f8fa',
          100: '#f3f3f4',
          200: '#cbdce9',
        },
      },
    },
  },
  plugins: [],
};

export default config;
