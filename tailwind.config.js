/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        studio: {
          bg: '#090B0E',
          surface: '#11141B',
          elevated: '#171B24',
          border: '#222735',
          accent: '#F59E0B',
        }
      }
    },
  },
  plugins: [],
}
