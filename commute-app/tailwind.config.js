/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      xs: '420px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    extend: {
      colors: {
        // Editorial Transit Almanac palette
        paper: {
          DEFAULT: '#f1e8d0',     // warm cream — page background
          deep: '#e7dcbe',        // slightly darker cream — cards
          fold: '#dccfa9',        // creased paper — dividers
          edge: '#cfc096',        // edge shadow
        },
        ink: {
          DEFAULT: '#181311',     // pressed-ink black with warm undertone
          soft: '#3a322d',        // body copy
          dim: '#7a6f63',         // tertiary
          ghost: '#a89b87',       // placeholder
        },
        rule: {
          DEFAULT: '#1d1815',     // hard horizontal rule
          soft: '#c9bb96',        // soft rule on paper
        },
        // Signature accents
        vermillion: {
          DEFAULT: '#c83a1f',     // hanko-stamp red
          deep: '#9c2a14',
          ink: '#5c1808',
        },
        cobalt: {
          DEFAULT: '#1f3a8a',     // train rail
          deep: '#152659',
        },
        pine: {
          DEFAULT: '#2a6940',     // bike availability
          deep: '#1a4528',
        },
        marigold: {
          DEFAULT: '#b07410',     // delays / warnings
          deep: '#7a4f08',
        },
        // Functional surface for embedded boards (split-flap aesthetic)
        board: {
          DEFAULT: '#1c1814',     // dark transit board surface
          raised: '#2a241e',
          phosphor: '#e8d8a3',    // amber LCD glow
        },
      },
      fontFamily: {
        display: ['"Fraunces"', '"Instrument Serif"', 'Georgia', 'serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        wider: '0.08em',
        widest: '0.22em',
      },
      boxShadow: {
        'card': '0 1px 0 rgba(28,24,20,0.04), 0 6px 14px -8px rgba(28,24,20,0.18)',
        'press': 'inset 0 1px 0 rgba(28,24,20,0.06)',
        'stamp': '0 0 0 1px rgba(200,58,31,0.45), 0 0 0 4px rgba(200,58,31,0.08)',
        'board': 'inset 0 1px 0 rgba(255,255,255,0.05), 0 8px 24px -12px rgba(0,0,0,0.6)',
      },
      backgroundImage: {
        'paper-grain': "radial-gradient(circle at 20% 10%, rgba(40,30,20,0.05), transparent 40%), radial-gradient(circle at 80% 90%, rgba(40,30,20,0.04), transparent 35%)",
        'rule-dotted': "repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 6px)",
      },
      keyframes: {
        'flap': {
          '0%': { transform: 'rotateX(90deg)', opacity: '0' },
          '60%': { transform: 'rotateX(-10deg)', opacity: '1' },
          '100%': { transform: 'rotateX(0deg)', opacity: '1' },
        },
        'slide-in': {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.85)' },
        },
      },
      animation: {
        'flap': 'flap 360ms cubic-bezier(.5,.1,.3,1) both',
        'slide-in': 'slide-in 380ms cubic-bezier(.2,.6,.2,1) both',
        'fade-in': 'fade-in 220ms ease-out both',
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
