/** @type {import('tailwindcss').Config} */
// Phase 1 design tokens. The `rk` palette resolves through the --rk-* CSS
// variables in index.css so one class works in BOTH themes (light default +
// Deep Midnight Navy). The static `midnight`/`gold` scales are the literal
// dark-navy spec values for boot/marketing surfaces that must not flip.
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        rk: {
          canvas: 'var(--rk-bg-0)',
          tint: 'var(--rk-bg-1)',
          surface1: 'var(--rk-surface-1)',
          surface2: 'var(--rk-surface-2)',
          surface3: 'var(--rk-surface-3)',
          ink: 'var(--rk-ink)',
          muted: 'var(--rk-muted)',
          faint: 'var(--rk-faint)',
          action: 'var(--rk-action)',
          actionhover: 'var(--rk-action-hover)',
          gold: 'var(--rk-gold)',
          goldbright: 'var(--rk-gold-bright)',
          border: 'var(--rk-border)',
          borderstrong: 'var(--rk-border-strong)',
        },
        midnight: {
          canvas: '#090E1A',
          tint: '#0D1526',
          surface1: '#111827',
          surface2: '#1B2438',
          surface3: '#24304A',
        },
        gold: {
          DEFAULT: '#F59E0B',
          bright: '#FBBF24',
          ink: '#090E1A',
        },
      },
      fontFamily: {
        sans: ['var(--rk-font-sans)'],
        display: ['var(--rk-font-display)'],
        mono: ['var(--rk-font-mono)'],
        hi: ['var(--rk-font-hi)'],
      },
      borderRadius: {
        // Canonical scale mirrored from --rk-r-* tokens in index.css.
        'rk-xs': '4px',
        'rk-sm': '12px',
        'rk-md': '20px',
        'rk-lg': '28px'
      },
      boxShadow: {
        rk1: 'var(--rk-elev-1)',
        rk2: 'var(--rk-elev-2)',
      },
      spacing: {
        sidebar: '16rem',
        'safe-b': 'env(safe-area-inset-bottom, 0px)',
      },
      maxWidth: {
        shell: '72rem',
      }
    }
  },
  plugins: [],
};
