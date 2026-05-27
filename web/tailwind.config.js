/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#050610',
          900: '#080A18',
          850: '#0A0D1F',
          800: '#0C1028',
        },
        neon: {
          blue: '#5CE1FF',
          violet: '#B07CFF',
          magenta: '#FF4FD8',
        },
      },
      boxShadow: {
        glowBlue: '0 0 24px rgba(92, 225, 255, 0.35), 0 0 64px rgba(92, 225, 255, 0.18)',
        glowViolet:
          '0 0 22px rgba(176, 124, 255, 0.30), 0 0 56px rgba(176, 124, 255, 0.18)',
        glass:
          '0 1px 0 rgba(255,255,255,0.06) inset, 0 18px 70px rgba(0,0,0,0.55)',
      },
      keyframes: {
        floaty: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        scan: {
          '0%': { transform: 'translateY(-120%)' },
          '100%': { transform: 'translateY(120%)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.95' },
        },
      },
      animation: {
        floaty: 'floaty 8s ease-in-out infinite',
        scan: 'scan 4.6s linear infinite',
        pulseGlow: 'pulseGlow 2.8s ease-in-out infinite',
      },
      backdropBlur: {
        glass: '18px',
      },
    },
  },
  plugins: [],
}

