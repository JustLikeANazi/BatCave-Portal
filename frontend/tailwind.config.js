export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        bat: {
          bg: '#07080c',
          surface: '#0c0f16',
          card: '#111520',
          hover: '#191d2a',
          border: '#232838',
          yellow: '#f5c518',
          'yellow-dark': '#d4a017'
        }
      }
    }
  },
  plugins: []
}
