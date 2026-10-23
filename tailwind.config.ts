import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: '#fbf8f1',
          2: '#f3eee2',
          3: '#e9e2d2',
        },
        ink: {
          DEFAULT: '#15130f',
          soft: '#4a463f',
          mute: '#8a857b',
        },
        honey: {
          DEFAULT: '#f2b705',
          deep: '#d99a00',
          ink: '#8a6100',
          soft: '#fff3c4',
        },
        line: {
          DEFAULT: 'rgba(21, 19, 15, 0.10)',
          strong: 'rgba(21, 19, 15, 0.22)',
        },
        // Legacy token names used across the inner pages, remapped to the new palette.
        hiveYellow: {
          DEFAULT: '#f2b705',
          light: '#fff3c4',
          dark: '#d99a00',
          text: '#8a6100',
        },
        hiveWhite: '#fbf8f1',
        hiveGray: {
          light: '#f3eee2',
          DEFAULT: '#6f6a61',
          dark: '#15130f',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        'hive-card': '0 1px 2px rgba(21, 19, 15, 0.04), 0 8px 24px -12px rgba(21, 19, 15, 0.12)',
        'hive-lift': '0 2px 4px rgba(21, 19, 15, 0.05), 0 24px 48px -16px rgba(21, 19, 15, 0.18)',
        'hive-glow': '0 0 0 4px rgba(242, 183, 5, 0.25)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      height: {
        13: '3.25rem',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.98)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        pulsate: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-bottom': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'fade-in': 'fade-in 0.4s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'scale-in': 'scale-in 0.3s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        pulsate: 'pulsate 2s ease-in-out infinite',
        'slide-in-right': 'slide-in-right 0.3s cubic-bezier(0.2, 0.7, 0.2, 1)',
        'slide-in-bottom': 'slide-in-bottom 0.4s cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
