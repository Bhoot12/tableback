/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        inset: 'var(--bg-inset)',
        linen: 'var(--bg-inset)',
        border: 'var(--border-subtle)',
        ink: 'var(--text-ink)',
        muted: 'var(--text-muted)',
        gold: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-primary-hover)',
          soft: 'var(--accent-primary-soft)',
        },
        sage: {
          DEFAULT: 'var(--status-sage)',
          soft: 'var(--status-sage-soft)',
        },
        ochre: {
          DEFAULT: 'var(--status-warning)',
          soft: 'var(--status-warning-soft)',
        },
        terracotta: {
          DEFAULT: 'var(--status-error)',
          soft: 'var(--status-error-soft)',
        },
        // Kept as aliases for any secondary component references
        copper: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-primary-hover)',
          soft: 'var(--accent-primary-soft)',
        },
        pine: {
          DEFAULT: 'var(--status-sage)',
          hover: '#24553F',
          soft: 'var(--status-sage-soft)',
        },
        brick: {
          DEFAULT: 'var(--status-error)',
          soft: 'var(--status-error-soft)',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
