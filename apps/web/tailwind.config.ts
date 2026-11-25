import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        brand: {
          50: '#f2f4f8',
          100: '#e2e7f0',
          200: '#c5cfe1',
          300: '#9badcc',
          400: '#6c85b0',
          500: '#496494',
          600: '#344c78',
          700: '#273b61',
          800: '#1d2d4d',
          900: '#14213d',
          950: '#0d1629',
          DEFAULT: '#14213d',
        },
        clay: {
          50: '#fdf6f0',
          100: '#fae8da',
          200: '#f3cdb2',
          500: '#c25929',
          600: '#a8471c',
          700: '#8a3916',
          DEFAULT: '#b44d1e',
        },
      },
    },
  },
  plugins: [],
};

export default config;
