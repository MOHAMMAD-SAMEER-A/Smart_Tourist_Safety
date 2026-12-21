import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        surface: {
          canvas: 'rgb(var(--surface-canvas) / <alpha-value>)',
          panel: 'rgb(var(--surface-panel) / <alpha-value>)',
          elevated: 'rgb(var(--surface-elevated) / <alpha-value>)',
          muted: 'rgb(var(--surface-muted) / <alpha-value>)',
        },
        ink: {
          primary: 'rgb(var(--ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
        },
        line: {
          subtle: 'rgb(var(--line-subtle) / <alpha-value>)',
          strong: 'rgb(var(--line-strong) / <alpha-value>)',
        },
        brand: {
          DEFAULT: 'rgb(var(--accent-brand) / <alpha-value>)',
          soft: 'rgb(var(--accent-brand-soft) / <alpha-value>)',
        },
        safe: '#10b981',
        caution: '#f59e0b',
        danger: '#ef4444',
        restricted: '#8b5cf6',
      },
      boxShadow: {
        glass: '0 12px 32px -12px rgba(2, 6, 23, 0.45)',
        'glow-danger': '0 0 0 1px rgba(239, 68, 68, 0.35), 0 0 24px -4px rgba(239, 68, 68, 0.45)',
        'glow-brand': '0 0 0 1px rgba(14, 165, 233, 0.35), 0 0 24px -6px rgba(14, 165, 233, 0.35)',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.75' },
          '70%, 100%': { transform: 'scale(1.45)', opacity: '0' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(0.24, 0, 0.38, 1) infinite',
        'slide-up': 'slide-up 0.22s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
