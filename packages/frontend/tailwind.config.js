/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Cosmic color palette
        cosmic: {
          50: '#e6e8ff',
          100: '#c4ccff', 
          200: '#9fb0ff',
          300: '#7a94ff',
          400: '#5a78ff',
          500: '#3b5bff',
          600: '#2845d9',
          700: '#1a31b3',
          800: '#0f1f8c',
          900: '#081466',
        },
        aurora: {
          50: '#fdf2ff',
          100: '#f9e5ff',
          200: '#f3cbff',
          300: '#eaa7ff',
          400: '#df7eff',
          500: '#d355ff',
          600: '#b833e6',
          700: '#9922cc',
          800: '#7a1bb3',
          900: '#5c1499',
        },
      },
      backgroundImage: {
        'cosmic': 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
        'nebula': 'linear-gradient(135deg, #3b5bff 0%, #d355ff 50%, #ff6b35 100%)',
        'aurora': 'linear-gradient(90deg, #d355ff 0%, #3b5bff 50%, #00f5ff 100%)',
      },
      fontFamily: {
        'space': ['Space Grotesk', 'monospace'],
        'code': ['Fira Code', 'Monaco', 'Consolas', 'monospace'],
      },
      animation: {
        'starfield': 'starfield 20s linear infinite',
        'cosmic-dust': 'cosmicDust 6s ease-in-out infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite alternate',
      },
      keyframes: {
        starfield: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-100px)' }
        },
        cosmicDust: {
          '0%': { transform: 'scale(0.8) rotate(0deg)', opacity: '0.3' },
          '50%': { transform: 'scale(1) rotate(180deg)', opacity: '0.5' },
          '100%': { transform: 'scale(0.8) rotate(360deg)', opacity: '0.3' }
        },
        glowPulse: {
          '0%': { boxShadow: '0 0 20px rgba(59, 91, 255, 0.3)' },
          '100%': { boxShadow: '0 0 40px rgba(59, 91, 255, 0.6)' }
        }
      },
      backdropBlur: {
        'xs': '2px',
      }
    },
  },
  plugins: [],
}