/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FAF7F2',
          100: '#F4EDE2',
          200: '#E8DAC6',
          300: '#D8C1A3',
        },
        oat: '#EFE7DA',
        caramel: {
          500: '#9E6B4B',
          600: '#8C5A3C',
          700: '#70462D',
          800: '#543320',
        },
      },
      fontFamily: {
        sans: [
          '"Noto Sans TC"',
          '"PingFang TC"',
          '"Microsoft JhengHei"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
