/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#006b5f',
        'primary-soft': '#14b8a6',
        secondary: '#a83a0a',
        surface: '#f8f9ff',
        'surface-low': '#eff4ff',
        'surface-high': '#dce9ff',
        ink: '#0b1c30',
        muted: '#3c4947',
        outline: '#bbcac6',
      },
      fontFamily: {
        heading: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 16px 45px rgba(11, 28, 48, 0.08)',
      },
    },
  },
};
