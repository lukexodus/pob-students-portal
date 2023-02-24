/** @type {import('tailwindcss').Config} */
module.exports = {
  // content: [
  //   "./index.html",
  //   "./src/**/*.{js,ts,jsx,tsx}"
  // ],
  purge: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  mode: 'jit',
  theme: {
    extend: {
      screens: {
        // 'md': {'min': '848px'}
      }
    },
  },
  plugins: [],
}
