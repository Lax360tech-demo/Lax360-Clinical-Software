/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: 'rgb(var(--theme-primary-50, 240 244 249) / <alpha-value>)',
          100: 'rgb(var(--theme-primary-100, 220 229 242) / <alpha-value>)',
          200: 'rgb(var(--theme-primary-200, 188 208 231) / <alpha-value>)',
          300: 'rgb(var(--theme-primary-300, 143 177 214) / <alpha-value>)',
          400: 'rgb(var(--theme-primary-400, 91 138 192) / <alpha-value>)',
          500: 'rgb(var(--theme-primary-500, 55 106 166) / <alpha-value>)',
          600: 'rgb(var(--theme-primary-600, 39 82 138) / <alpha-value>)',
          700: 'rgb(var(--theme-primary-700, 32 66 112) / <alpha-value>)',
          800: 'rgb(var(--theme-primary-800, 28 56 94) / <alpha-value>)',
          900: 'rgb(var(--theme-primary-900, 15 37 68) / <alpha-value>)',
          950: 'rgb(var(--theme-primary-950, 9 24 46) / <alpha-value>)',
        },
        teal: {
          50: 'rgb(var(--theme-accent-50, 240 253 250) / <alpha-value>)',
          100: 'rgb(var(--theme-accent-100, 204 251 241) / <alpha-value>)',
          200: 'rgb(var(--theme-accent-200, 153 246 228) / <alpha-value>)',
          300: 'rgb(var(--theme-accent-300, 94 234 212) / <alpha-value>)',
          400: 'rgb(var(--theme-accent-400, 45 212 191) / <alpha-value>)',
          500: 'rgb(var(--theme-accent-500, 20 184 166) / <alpha-value>)',
          600: 'rgb(var(--theme-accent-600, 13 148 136) / <alpha-value>)',
          700: 'rgb(var(--theme-accent-700, 15 118 110) / <alpha-value>)',
          800: 'rgb(var(--theme-accent-800, 17 94 89) / <alpha-value>)',
          900: 'rgb(var(--theme-accent-900, 19 78 74) / <alpha-value>)',
        },
        surface: {
          canvas: '#f4f6f9',
          card: '#ffffff',
          subtle: '#f8fafc',
          hover: '#f1f5f9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 2px 0 rgba(15, 37, 68, 0.04), 0 1px 3px 0 rgba(15, 37, 68, 0.03)',
        'card-hover': '0 4px 12px -2px rgba(15, 37, 68, 0.07), 0 2px 4px -1px rgba(15, 37, 68, 0.04)',
        'dropdown': '0 10px 25px -5px rgba(15, 37, 68, 0.12), 0 4px 10px -4px rgba(15, 37, 68, 0.06)',
        'modal': '0 20px 50px -12px rgba(15, 37, 68, 0.25)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
      },
    },
  },
  plugins: [],
}
