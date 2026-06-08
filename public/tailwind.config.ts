import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#1f6feb', hover: '#1a5fd0', soft: '#eaf2ff' },
        // "Golden Hour" — guest-facing palette, theme-driven via CSS variables
        // (see globals.css :root / .light). Channels are "R G B" so Tailwind
        // opacity modifiers (bg-ink/60, text-amber-light, etc.) keep working.
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          soft: 'rgb(var(--c-ink-soft) / <alpha-value>)',
          line: 'rgb(var(--c-ink-line) / <alpha-value>)',
        },
        ivory: {
          DEFAULT: 'rgb(var(--c-ivory) / <alpha-value>)',
          dim: 'rgb(var(--c-ivory-dim) / <alpha-value>)',
        },
        sand: 'rgb(var(--c-sand) / <alpha-value>)',
        amber: {
          DEFAULT: 'rgb(var(--c-amber) / <alpha-value>)',
          light: 'rgb(var(--c-amber-light) / <alpha-value>)',
          deep: 'rgb(var(--c-amber-deep) / <alpha-value>)',
        },
        // Fixed dark ink for text that always sits on the gold accent.
        'gold-ink': '#1b140b',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        body: ['var(--font-hanken)', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        glow: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.8' },
        },
      },
      animation: {
        rise: 'rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) backwards',
        glow: 'glow 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

export default config
