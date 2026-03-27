/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // ─── Color Palette ────────────────────────────────────────────────────
      colors: {
        // Deep Navy family  (primary backgrounds)
        navy: {
          950: '#04050f',
          900: '#080c1a',
          800: '#0d1225',
          700: '#111930',
          600: '#17213d',
          500: '#1d2b4f',
          400: '#263560',
          300: '#3a4e80',
          200: '#5570a8',
          100: '#7a96cc',
          50:  '#b4c6e8',
        },
        // Electric Purple family  (primary accent)
        purple: {
          950: '#1a0033',
          900: '#260047',
          800: '#370066',
          700: '#4d0099',
          600: '#6200cc',
          500: '#7c00ff',  // ← electric purple core
          400: '#9933ff',
          300: '#b366ff',
          200: '#cc99ff',
          100: '#e5ccff',
          50:  '#f5eeff',
        },
        // Teal Accent family  (secondary accent)
        teal: {
          950: '#001a1a',
          900: '#002b2b',
          800: '#004040',
          700: '#006060',
          600: '#008080',
          500: '#00b4b4',   // ← teal core
          400: '#00cccc',
          300: '#33dddd',
          200: '#66e5e5',
          100: '#99eeee',
          50:  '#ccf7f7',
        },
        // Semantic aliases (mapped to CSS vars — kept in sync with globals.css)
        background:   'hsl(var(--background))',
        foreground:   'hsl(var(--foreground))',
        card:         { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        popover:      { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        primary:      { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary:    { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        muted:        { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent:       { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        destructive:  { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        border:       'hsl(var(--border))',
        input:        'hsl(var(--input))',
        ring:         'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
      },

      // ─── Border Radius ────────────────────────────────────────────────────
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
      },

      // ─── Typography ───────────────────────────────────────────────────────
      fontFamily: {
        sans:  ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        mono:  ['var(--font-mono)', 'JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['var(--font-display)', 'Outfit', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },

      // ─── Spacing / Sizing ─────────────────────────────────────────────────
      spacing: {
        '13': '3.25rem',
        '15': '3.75rem',
        '18': '4.5rem',
        '22': '5.5rem',
        '128': '32rem',
        '144': '36rem',
      },

      // ─── Animations ───────────────────────────────────────────────────────
      keyframes: {
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-out': {
          '0%':   { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(8px)' },
        },
        'slide-in-right': {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%':   { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 8px 2px hsl(var(--primary) / 0.4)' },
          '50%':       { boxShadow: '0 0 24px 8px hsl(var(--primary) / 0.7)' },
        },
        'grid-flow': {
          '0%':   { backgroundPosition: '0% 0%' },
          '100%': { backgroundPosition: '100% 100%' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'spin-slow': {
          '100%': { transform: 'rotate(360deg)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':       { transform: 'translateY(-12px)' },
        },
        'border-beam': {
          '100%': { 'offset-distance': '100%' },
        },
      },
      animation: {
        'fade-in':        'fade-in 0.3s ease-out',
        'fade-out':       'fade-out 0.3s ease-in',
        'slide-in-right': 'slide-in-right 0.35s ease-out',
        'slide-in-left':  'slide-in-left 0.35s ease-out',
        'scale-in':       'scale-in 0.25s ease-out',
        'glow-pulse':     'glow-pulse 2.5s ease-in-out infinite',
        'grid-flow':      'grid-flow 8s linear infinite',
        shimmer:          'shimmer 1.6s linear infinite',
        'spin-slow':      'spin-slow 8s linear infinite',
        float:            'float 4s ease-in-out infinite',
        'border-beam':    'border-beam 6s linear infinite',
      },

      // ─── Box Shadows ──────────────────────────────────────────────────────
      boxShadow: {
        'glow-purple': '0 0 16px 4px rgba(124, 0, 255, 0.45)',
        'glow-teal':   '0 0 16px 4px rgba(0, 180, 180, 0.40)',
        'glow-sm':     '0 0 8px 2px rgba(124, 0, 255, 0.30)',
        glass:         '0 4px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.06)',
        card:          '0 8px 32px rgba(0, 0, 0, 0.5)',
        'card-hover':  '0 16px 48px rgba(0, 0, 0, 0.6), 0 0 24px rgba(124, 0, 255, 0.2)',
      },

      // ─── Backdrop Blur ────────────────────────────────────────────────────
      backdropBlur: {
        xs: '2px',
      },

      // ─── Background Images ────────────────────────────────────────────────
      backgroundImage: {
        'gradient-radial':  'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':   'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'noise':            "url('/assets/noise.svg')",
        'grid-pattern':     "url('/assets/grid.svg')",
        'hero-glow':        'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(124,0,255,0.25) 0%, transparent 70%)',
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
  ],
};
