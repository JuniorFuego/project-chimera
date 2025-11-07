/**
 * Design Tokens for Project Chimera - Celestial Theme
 * 
 * This file contains all the design tokens that define the visual language
 * of Project Chimera, inspired by celestial and cosmic aesthetics.
 */

// Color Palette - Celestial Theme
export const colors = {
  // Primary Colors - Deep Space Blues and Purples
  primary: {
    50: '#e6e8ff',   // Lightest nebula
    100: '#c4ccff',  // Light cosmic mist
    200: '#9fb0ff',  // Stellar blue
    300: '#7a94ff',  // Bright star
    400: '#5a78ff',  // Galaxy core
    500: '#3b5bff',  // Primary cosmic blue
    600: '#2845d9',  // Deep space
    700: '#1a31b3',  // Dark nebula
    800: '#0f1f8c',  // Void blue
    900: '#081466',  // Deepest space
  },

  // Secondary Colors - Aurora and Solar
  secondary: {
    50: '#fdf2ff',   // Lightest aurora
    100: '#f9e5ff',  // Aurora mist
    200: '#f3cbff',  // Solar wind
    300: '#eaa7ff',  // Bright aurora
    400: '#df7eff',  // Aurora peak
    500: '#d355ff',  // Aurora core
    600: '#b833e6',  // Solar flare
    700: '#9922cc',  // Cosmic purple
    800: '#7a1bb3',  // Deep aurora
    900: '#5c1499',  // Aurora depths
  },

  // Accent Colors - Starlight and Energy
  accent: {
    gold: '#ffd700',      // Starlight gold
    silver: '#c0c0c0',   // Moonbeam silver
    cosmic: '#00f5ff',   // Cosmic cyan
    energy: '#ff6b35',   // Energy orange
    plasma: '#ff0080',   // Plasma pink
  },

  // Neutral Colors - Space Grays
  neutral: {
    0: '#ffffff',     // Pure light
    50: '#f8fafc',    // Starlight
    100: '#f1f5f9',   // Light mist
    200: '#e2e8f0',   // Soft gray
    300: '#cbd5e1',   // Medium gray
    400: '#94a3b8',   // Cool gray
    500: '#64748b',   // Slate
    600: '#475569',   // Dark slate
    700: '#334155',   // Space gray
    800: '#1e293b',   // Deep space
    900: '#0f172a',   // Void black
    1000: '#000000',  // Absolute void
  },

  // Status Colors
  status: {
    success: {
      light: '#10b981', // Emerald green
      main: '#059669',
      dark: '#047857',
    },
    warning: {
      light: '#f59e0b', // Amber
      main: '#d97706',
      dark: '#b45309',
    },
    error: {
      light: '#ef4444', // Red
      main: '#dc2626',
      dark: '#b91c1c',
    },
    info: {
      light: '#3b82f6', // Blue
      main: '#2563eb',
      dark: '#1d4ed8',
    },
  },

  // Background Gradients
  gradients: {
    cosmic: 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
    nebula: 'linear-gradient(135deg, #3b5bff 0%, #d355ff 50%, #ff6b35 100%)',
    aurora: 'linear-gradient(90deg, #d355ff 0%, #3b5bff 50%, #00f5ff 100%)',
    starfield: 'radial-gradient(circle at 25% 25%, #3b5bff 0%, transparent 50%), radial-gradient(circle at 75% 75%, #d355ff 0%, transparent 50%), linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
  },
};

// Typography Scale
export const typography = {
  fontFamily: {
    primary: ['Inter', 'system-ui', 'sans-serif'],
    secondary: ['Space Grotesk', 'monospace'],
    mono: ['Fira Code', 'Monaco', 'Consolas', 'monospace'],
  },
  
  fontSize: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
    '5xl': '3rem',      // 48px
    '6xl': '3.75rem',   // 60px
    '7xl': '4.5rem',    // 72px
    '8xl': '6rem',      // 96px
    '9xl': '8rem',      // 128px
  },
  
  fontWeight: {
    thin: 100,
    extralight: 200,
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
    black: 900,
  },
  
  lineHeight: {
    none: 1,
    tight: 1.25,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },
  
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0em',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },
};

// Spacing Scale
export const spacing = {
  0: '0px',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  7: '1.75rem',   // 28px
  8: '2rem',      // 32px
  9: '2.25rem',   // 36px
  10: '2.5rem',   // 40px
  11: '2.75rem',  // 44px
  12: '3rem',     // 48px
  14: '3.5rem',   // 56px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
  28: '7rem',     // 112px
  32: '8rem',     // 128px
  36: '9rem',     // 144px
  40: '10rem',    // 160px
  44: '11rem',    // 176px
  48: '12rem',    // 192px
  52: '13rem',    // 208px
  56: '14rem',    // 224px
  60: '15rem',    // 240px
  64: '16rem',    // 256px
  72: '18rem',    // 288px
  80: '20rem',    // 320px
  96: '24rem',    // 384px
};

// Border Radius
export const borderRadius = {
  none: '0px',
  sm: '0.125rem',   // 2px
  base: '0.25rem',  // 4px
  md: '0.375rem',   // 6px
  lg: '0.5rem',     // 8px
  xl: '0.75rem',    // 12px
  '2xl': '1rem',    // 16px
  '3xl': '1.5rem',  // 24px
  full: '9999px',
};

// Shadows - Cosmic Glow Effects
export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
  
  // Cosmic Glows
  glow: {
    primary: '0 0 20px rgba(59, 91, 255, 0.3), 0 0 40px rgba(59, 91, 255, 0.2), 0 0 60px rgba(59, 91, 255, 0.1)',
    secondary: '0 0 20px rgba(211, 85, 255, 0.3), 0 0 40px rgba(211, 85, 255, 0.2), 0 0 60px rgba(211, 85, 255, 0.1)',
    accent: '0 0 20px rgba(255, 215, 0, 0.3), 0 0 40px rgba(255, 215, 0, 0.2), 0 0 60px rgba(255, 215, 0, 0.1)',
    energy: '0 0 20px rgba(255, 107, 53, 0.3), 0 0 40px rgba(255, 107, 53, 0.2), 0 0 60px rgba(255, 107, 53, 0.1)',
  },
};

// Breakpoints - Mobile First
export const breakpoints = {
  xs: '320px',   // Mobile small
  sm: '640px',   // Mobile large
  md: '768px',   // Tablet
  lg: '1024px',  // Desktop small
  xl: '1280px',  // Desktop large
  '2xl': '1536px', // Desktop extra large
};

// Z-Index Scale
export const zIndex = {
  hide: -1,
  auto: 'auto',
  base: 0,
  docked: 10,
  dropdown: 1000,
  sticky: 1100,
  banner: 1200,
  overlay: 1300,
  modal: 1400,
  popover: 1500,
  skipLink: 1600,
  toast: 1700,
  tooltip: 1800,
};

// Animation Durations and Easings
export const animation = {
  duration: {
    fastest: '75ms',
    faster: '100ms',
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
    slower: '500ms',
    slowest: '1000ms',
  },
  
  easing: {
    linear: 'linear',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    elastic: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
};

// Component Sizes
export const componentSizes = {
  button: {
    sm: {
      height: '32px',
      padding: '0 12px',
      fontSize: typography.fontSize.sm,
    },
    md: {
      height: '40px',
      padding: '0 16px',
      fontSize: typography.fontSize.base,
    },
    lg: {
      height: '48px',
      padding: '0 24px',
      fontSize: typography.fontSize.lg,
    },
    xl: {
      height: '56px',
      padding: '0 32px',
      fontSize: typography.fontSize.xl,
    },
  },
  
  input: {
    sm: {
      height: '32px',
      padding: '0 12px',
      fontSize: typography.fontSize.sm,
    },
    md: {
      height: '40px',
      padding: '0 16px',
      fontSize: typography.fontSize.base,
    },
    lg: {
      height: '48px',
      padding: '0 20px',
      fontSize: typography.fontSize.lg,
    },
  },
};

// Export combined theme object
export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  breakpoints,
  zIndex,
  animation,
  componentSizes,
} as const;

export type Theme = typeof theme;
