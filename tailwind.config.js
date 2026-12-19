/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#E8EFE5',
          100: '#E8EFE5',
          200: '#B6C9B2',
          600: '#496B50',
          800: '#202C24',
          900: '#202C24',
          950: '#202C24',
        },
      },
    },
  },
  plugins: [],
};
