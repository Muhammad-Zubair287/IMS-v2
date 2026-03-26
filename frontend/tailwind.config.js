/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Roboto Mono', 'SF Mono', 'monospace'],
      },
      colors: {
        // Brand
        'brand-black': '#0A1628',
        'brand-navy': '#0F2544',
        // Action / Accent
        accent: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          active: '#1E40AF',
          tint: '#EFF6FF',
          mid: '#BFDBFE',
        },
        // Semantic
        success: {
          DEFAULT: '#16A34A',
          bg: '#F0FDF4',
        },
        warning: {
          DEFAULT: '#D97706',
          bg: '#FFFBEB',
        },
        danger: {
          DEFAULT: '#DC2626',
          bg: '#FFF1F2',
        },
        info: {
          DEFAULT: '#0284C7',
          bg: '#F0F9FF',
        },
        // Sidebar
        sidebar: {
          DEFAULT: '#0F1E35',
          active: '#1E3A5F',
          hover: '#162B4D',
        },
        // Page background
        'page-bg': '#F9FAFB',
        // Tier badges
        tier: {
          starter: '#475569',
          growth: '#1D4ED8',
          enterprise: '#7C3AED',
        },
      },
      boxShadow: {
        // Elevation levels per design spec
        'level-0': 'none',
        'level-1': '0px 1px 3px rgba(0,0,0,0.08), 0px 1px 2px rgba(0,0,0,0.04)',
        'level-2': '0px 4px 6px rgba(0,0,0,0.07), 0px 2px 4px rgba(0,0,0,0.05)',
        'level-3': '0px 10px 24px rgba(0,0,0,0.10), 0px 4px 8px rgba(0,0,0,0.06)',
        'level-4': '0px 20px 40px rgba(0,0,0,0.14), 0px 8px 16px rgba(0,0,0,0.08)',
        card: '0px 1px 3px rgba(0,0,0,0.08), 0px 1px 2px rgba(0,0,0,0.04)',
      },
      borderRadius: {
        btn: '6px',
        card: '8px',
        modal: '12px',
        chip: '9999px',
        tag: '4px',
      },
      fontSize: {
        'display-xl': ['36px', { lineHeight: '44px', letterSpacing: '-0.6px', fontWeight: '700' }],
        'display-lg': ['32px', { lineHeight: '40px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-md': ['28px', { lineHeight: '36px', letterSpacing: '-0.4px', fontWeight: '700' }],
        'display-sm': ['24px', { lineHeight: '32px', letterSpacing: '-0.3px', fontWeight: '600' }],
        'heading-lg': ['20px', { lineHeight: '28px', letterSpacing: '-0.2px', fontWeight: '600' }],
        'heading-md': ['18px', { lineHeight: '26px', letterSpacing: '-0.1px', fontWeight: '600' }],
        'heading-sm': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0px' }],
        'body-md': ['14px', { lineHeight: '22px', letterSpacing: '0px' }],
        'body-sm': ['13px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-md': ['13px', { lineHeight: '18px', letterSpacing: '0.2px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.3px', fontWeight: '500' }],
        'number-hero': ['48px', { lineHeight: '52px', letterSpacing: '-0.8px', fontWeight: '700' }],
        'number-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.6px', fontWeight: '700' }],
        'number-md': ['24px', { lineHeight: '30px', letterSpacing: '-0.3px', fontWeight: '600' }],
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1440px',
      },
      transitionDuration: {
        80: '80ms',
        150: '150ms',
        200: '200ms',
        250: '250ms',
        300: '300ms',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-right': {
          '0%': { transform: 'translateX(380px)' },
          '100%': { transform: 'translateX(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s linear infinite',
        'scale-in': 'scale-in 200ms ease-out',
        'slide-up': 'slide-up 250ms ease-out',
        'slide-right': 'slide-right 300ms ease-out',
        'fade-in': 'fade-in 200ms ease',
      },
    },
  },
  plugins: [],
}
