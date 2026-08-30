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
          950: '#071426',
          900: '#0B1F3A', // Hero / Header Deep Navy Blue
          800: '#132B4F',
          700: '#1D3B68',
        },
        primary: {
          DEFAULT: '#2563EB', // Government Blue
          hover: '#1D4ED8',
          light: '#EFF6FF',
          dark: '#1E40AF',
        },
        govRed: {
          DEFAULT: '#DC2626', // Government Red Hero CTA
          hover: '#B91C1C',
          light: '#FEF2F2',
          dark: '#991B1B',
        },
        accent: {
          DEFAULT: '#EA580C', // Tricolor Saffron/Orange
          hover: '#C2410C',
          light: '#FFF7ED',
          dark: '#9A3412',
          border: '#FED7AA',
        },
        success: {
          DEFAULT: '#16A34A', // Tricolor Green / Verified
          light: '#F0FDF4',
          dark: '#15803D',
          border: '#BBF7D0',
        },
        warning: {
          DEFAULT: '#D97706', // Needs Review / Warning
          light: '#FFFBEB',
          dark: '#B45309',
          border: '#FDE68A',
        },
        danger: {
          DEFAULT: '#DC2626', // Failed / Danger
          light: '#FEF2F2',
          dark: '#B91C1C',
          border: '#FECACA',
        },
        surface: {
          bg: '#F7F9FC',
          card: '#FFFFFF',
          sidebar: '#0B1F3A',
          subtle: '#F1F5F9',
        },
        content: {
          DEFAULT: '#172033',
          muted: '#667085',
          light: '#94A3B8',
        },
        appBorder: {
          DEFAULT: '#E4E7EC',
          dark: '#CBD5E1',
          light: '#F1F5F9',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(16, 24, 40, 0.06), 0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        'card-hover': '0 4px 6px -2px rgba(16, 24, 40, 0.05), 0 10px 15px -3px rgba(16, 24, 40, 0.08)',
        'modal': '0 20px 25px -5px rgba(11, 31, 58, 0.1), 0 8px 10px -6px rgba(11, 31, 58, 0.1)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glass-inset': 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.1)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'float-reverse': 'floatRev 10s ease-in-out infinite',
        'shimmer': 'shimmer 3s infinite linear',
        'glow-pulse': 'glow 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) scale(1)' },
          '50%': { transform: 'translateY(-14px) scale(1.06)' },
        },
        floatRev: {
          '0%, 100%': { transform: 'translateY(0px) scale(1.06)' },
          '50%': { transform: 'translateY(14px) scale(0.94)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(200%)' },
        },
        glow: {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '0.75' },
        }
      }
    },
  },
  plugins: [],
}
