import { theme } from '@/styles/design-tokens';
import { ButtonStyleProps } from './Button.types';

/**
 * Generate button styles based on variant, size, and state
 */
export const getButtonStyles = ({ variant, size, disabled, loading }: ButtonStyleProps) => {
  const baseStyles = {
    base: `
      relative inline-flex items-center justify-center
      font-medium rounded-lg border border-transparent
      transition-all duration-200 ease-out
      focus:outline-none focus:ring-2 focus:ring-offset-2
      active:transform active:scale-95
      overflow-hidden
      ${disabled || loading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
    `.replace(/\s+/g, ' ').trim(),
    
    glow: `
      absolute inset-0 rounded-lg opacity-0 pointer-events-none
      transition-all duration-300 ease-out
    `.replace(/\s+/g, ' ').trim(),
    
    content: `
      relative z-10 flex items-center justify-center gap-2
    `.replace(/\s+/g, ' ').trim(),
    
    text: `
      leading-none
    `.replace(/\s+/g, ' ').trim(),
    
    iconStart: `
      flex-shrink-0
    `.replace(/\s+/g, ' ').trim(),
    
    iconEnd: `
      flex-shrink-0
    `.replace(/\s+/g, ' ').trim(),
  };

  // Size styles
  const sizeStyles = {
    sm: `
      h-8 px-3 text-sm font-medium
    `.replace(/\s+/g, ' ').trim(),
    
    md: `
      h-10 px-4 text-base font-medium
    `.replace(/\s+/g, ' ').trim(),
    
    lg: `
      h-12 px-6 text-lg font-semibold
    `.replace(/\s+/g, ' ').trim(),
    
    xl: `
      h-14 px-8 text-xl font-semibold
    `.replace(/\s+/g, ' ').trim(),
  };

  // Variant styles with cosmic theme
  const variantStyles = {
    primary: `
      bg-gradient-to-r from-blue-600 to-blue-500
      text-white border-blue-500
      hover:from-blue-700 hover:to-blue-600
      hover:shadow-[0_0_20px_rgba(59,91,255,0.4)]
      focus:ring-blue-500
      ${baseStyles.glow} bg-gradient-to-r from-blue-400 to-purple-400
    `.replace(/\s+/g, ' ').trim(),
    
    secondary: `
      bg-gradient-to-r from-purple-600 to-pink-500
      text-white border-purple-500
      hover:from-purple-700 hover:to-pink-600
      hover:shadow-[0_0_20px_rgba(211,85,255,0.4)]
      focus:ring-purple-500
      ${baseStyles.glow} bg-gradient-to-r from-purple-400 to-pink-400
    `.replace(/\s+/g, ' ').trim(),
    
    ghost: `
      bg-transparent text-gray-300
      border-gray-600 hover:bg-gray-800/50
      hover:text-white hover:border-gray-500
      hover:shadow-[0_0_15px_rgba(156,163,175,0.3)]
      focus:ring-gray-500
      ${baseStyles.glow} bg-gray-400/20
    `.replace(/\s+/g, ' ').trim(),
    
    outline: `
      bg-transparent text-blue-400
      border-blue-400 hover:bg-blue-400/10
      hover:text-blue-300 hover:border-blue-300
      hover:shadow-[0_0_15px_rgba(59,91,255,0.3)]
      focus:ring-blue-400
      ${baseStyles.glow} bg-blue-400/20
    `.replace(/\s+/g, ' ').trim(),
    
    danger: `
      bg-gradient-to-r from-red-600 to-red-500
      text-white border-red-500
      hover:from-red-700 hover:to-red-600
      hover:shadow-[0_0_20px_rgba(239,68,68,0.4)]
      focus:ring-red-500
      ${baseStyles.glow} bg-gradient-to-r from-red-400 to-orange-400
    `.replace(/\s+/g, ' ').trim(),
  };

  return {
    base: baseStyles.base,
    glow: baseStyles.glow,
    content: baseStyles.content,
    text: baseStyles.text,
    iconStart: baseStyles.iconStart,
    iconEnd: baseStyles.iconEnd,
    size: sizeStyles[size],
    variant: variantStyles[variant],
  };
};