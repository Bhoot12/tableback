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
        copper: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-primary-hover)',
          soft: 'var(--accent-primary-soft)',
        },
        pine: {
          DEFAULT: 'var(--status-sage)',
          hover: '#0F5132',
          soft: 'var(--status-sage-soft)',
        },
        brick: {
          DEFAULT: 'var(--status-error)',
          soft: 'var(--status-error-soft)',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
