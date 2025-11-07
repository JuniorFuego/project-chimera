import { theme } from '@/styles/design-tokens';
import { CardStyleProps } from './Card.types';

/**
 * Generate card styles based on variant, size, and state
 */
export const getCardStyles = ({ variant, size, interactive, glowing }: CardStyleProps) => {
  const baseStyles = {
    base: `
      relative rounded-xl overflow-hidden
      transition-all duration-300 ease-out
      ${interactive ? 'cursor-pointer' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    glow: `
      absolute inset-0 rounded-xl opacity-0 pointer-events-none
      transition-all duration-500 ease-out
      ${glowing ? 'opacity-30' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    content: `
      relative z-10 h-full flex flex-col
    `.replace(/\s+/g, ' ').trim(),
    
    header: `
      flex-shrink-0 border-b border-gray-700/50
    `.replace(/\s+/g, ' ').trim(),
    
    body: `
      flex-grow
    `.replace(/\s+/g, ' ').trim(),
    
    footer: `
      flex-shrink-0 border-t border-gray-700/50
    `.replace(/\s+/g, ' ').trim(),
  };

  // Size styles
  const sizeStyles = {
    sm: `
      p-4
    `.replace(/\s+/g, ' ').trim(),
    
    md: `
      p-6
    `.replace(/\s+/g, ' ').trim(),
    
    lg: `
      p-8
    `.replace(/\s+/g, ' ').trim(),
  };

  // Header/Footer padding styles
  const headerFooterPadding = {
    sm: 'px-4 py-3',
    md: 'px-6 py-4',
    lg: 'px-8 py-5',
  };

  // Variant styles with cosmic theme
  const variantStyles = {
    default: `
      bg-gray-900/80 border border-gray-700/50
      ${interactive ? 'hover:bg-gray-800/90 hover:border-gray-600/60' : ''}
      ${glowing ? 'shadow-lg' : 'shadow-md'}
    `.replace(/\s+/g, ' ').trim(),
    
    elevated: `
      bg-gray-900/90 border border-gray-600/50
      shadow-xl backdrop-blur-sm
      ${interactive ? 'hover:bg-gray-800/95 hover:border-gray-500/60 hover:shadow-2xl' : ''}
      ${glowing ? 'hover:shadow-[0_0_30px_rgba(59,91,255,0.3)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    outlined: `
      bg-transparent border-2 border-gray-600
      ${interactive ? 'hover:bg-gray-900/30 hover:border-gray-500' : ''}
      ${glowing ? 'hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,91,255,0.2)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    glass: `
      bg-gray-900/20 border border-gray-500/30
      backdrop-blur-md backdrop-saturate-150
      ${interactive ? 'hover:bg-gray-800/30 hover:border-gray-400/40' : ''}
      ${glowing ? 'hover:shadow-[0_0_25px_rgba(156,163,175,0.2)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    cosmic: `
      bg-gradient-to-br from-gray-900/90 to-blue-900/40
      border border-blue-500/30 shadow-xl
      ${interactive ? 'hover:from-gray-800/95 hover:to-blue-800/50 hover:border-blue-400/50' : ''}
      ${glowing ? 'shadow-[0_0_40px_rgba(59,91,255,0.25)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
  };

  // Glow color based on variant
  const glowColors = {
    default: 'bg-gradient-to-br from-gray-400/30 to-gray-600/30',
    elevated: 'bg-gradient-to-br from-blue-400/30 to-purple-400/30',
    outlined: 'bg-gradient-to-br from-blue-400/20 to-blue-600/20',
    glass: 'bg-gradient-to-br from-gray-300/20 to-gray-500/20',
    cosmic: 'bg-gradient-to-br from-blue-400/40 to-purple-500/40',
  };

  return {
    base: baseStyles.base,
    glow: `${baseStyles.glow} ${glowColors[variant]}`,
    content: baseStyles.content,
    header: `${baseStyles.header} ${headerFooterPadding[size]}`,
    body: `${baseStyles.body} ${sizeStyles[size]}`,
    footer: `${baseStyles.footer} ${headerFooterPadding[size]}`,
    size: sizeStyles[size],
    variant: variantStyles[variant],
  };
};