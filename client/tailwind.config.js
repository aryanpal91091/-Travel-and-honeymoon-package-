/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ocean: {
          DEFAULT: '#123B5D',
          dark: '#0C2942',
          light: '#1C517D',
        },
        turquoise: {
          DEFAULT: '#20B8A9',
          dark: '#17988B',
          light: '#E6F7F5',
        },
        amberwarm: {
          DEFAULT: '#FF9F43',
          dark: '#E88628',
          light: '#FFF4E8',
        },
        surface: {
          DEFAULT: '#F4F7FB',
          container: '#FFFFFF',
          tonal: '#EBF2F8',
        },
        offwhite: '#F8FAFC',
        navy: '#172B4D',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        m3: '24px',
        'm3-lg': '28px',
      },
      boxShadow: {
        card: '0 2px 8px -2px rgba(18, 59, 93, 0.08), 0 8px 24px -6px rgba(18, 59, 93, 0.08)',
        cardHover: '0 6px 16px -4px rgba(18, 59, 93, 0.12), 0 18px 36px -10px rgba(18, 59, 93, 0.14)',
        m3Sheet: '0 -8px 32px rgba(18, 59, 93, 0.16)',
      },
    },
  },
  plugins: [],
};
