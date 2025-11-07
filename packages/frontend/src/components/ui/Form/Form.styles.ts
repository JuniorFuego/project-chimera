import { theme } from '@/styles/design-tokens';
import { FormControlStyleProps } from './Form.types';

/**
 * Generate form control styles based on variant, size, and state
 */
export const getFormControlStyles = ({ variant, size, error, disabled, focused }: FormControlStyleProps) => {
  const baseStyles = {
    container: `
      relative flex flex-col gap-1
    `.replace(/\s+/g, ' ').trim(),
    
    label: `
      text-sm font-medium text-gray-300
      ${disabled ? 'opacity-50' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    inputContainer: `
      relative flex items-center
    `.replace(/\s+/g, ' ').trim(),
    
    input: `
      w-full rounded-lg border transition-all duration-200 ease-out
      focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900
      placeholder-gray-500
      ${disabled ? 'cursor-not-allowed opacity-60' : ''}
      ${error ? 'border-red-500 focus:border-red-400 focus:ring-red-500/20' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    icon: `
      absolute z-10 pointer-events-none text-gray-400
      ${disabled ? 'opacity-50' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    helperText: `
      text-xs mt-1
      ${error ? 'text-red-400' : 'text-gray-500'}
    `.replace(/\s+/g, ' ').trim(),
    
    glow: `
      absolute inset-0 rounded-lg opacity-0 pointer-events-none
      transition-all duration-300 ease-out
      ${focused && !error ? 'opacity-50' : ''}
    `.replace(/\s+/g, ' ').trim(),
  };

  // Size styles
  const sizeStyles = {
    sm: {
      input: 'h-8 px-3 text-sm',
      icon: 'w-4 h-4',
      iconStart: 'left-3',
      iconEnd: 'right-3',
      inputWithStartIcon: 'pl-9',
      inputWithEndIcon: 'pr-9',
    },
    md: {
      input: 'h-10 px-4 text-base',
      icon: 'w-5 h-5',
      iconStart: 'left-3',
      iconEnd: 'right-3',
      inputWithStartIcon: 'pl-10',
      inputWithEndIcon: 'pr-10',
    },
    lg: {
      input: 'h-12 px-5 text-lg',
      icon: 'w-6 h-6',
      iconStart: 'left-4',
      iconEnd: 'right-4',
      inputWithStartIcon: 'pl-12',
      inputWithEndIcon: 'pr-12',
    },
  };

  // Variant styles with cosmic theme
  const variantStyles = {
    default: `
      bg-gray-800/50 border-gray-600 text-white
      hover:border-gray-500 focus:border-blue-400 focus:ring-blue-500/20
      ${focused ? 'shadow-[0_0_15px_rgba(59,91,255,0.2)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    filled: `
      bg-gray-700/70 border-transparent text-white
      hover:bg-gray-700/90 focus:bg-gray-700 focus:border-blue-400 focus:ring-blue-500/20
      ${focused ? 'shadow-[0_0_15px_rgba(59,91,255,0.2)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    outlined: `
      bg-transparent border-2 border-gray-600 text-white
      hover:border-gray-500 focus:border-blue-400 focus:ring-blue-500/20
      ${focused ? 'shadow-[0_0_15px_rgba(59,91,255,0.2)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
    
    cosmic: `
      bg-gradient-to-r from-gray-900/80 to-blue-900/30 border-blue-500/30 text-white
      hover:border-blue-400/50 focus:border-blue-300 focus:ring-blue-400/30
      ${focused ? 'shadow-[0_0_20px_rgba(59,91,255,0.3)]' : ''}
    `.replace(/\s+/g, ' ').trim(),
  };

  // Glow colors based on variant
  const glowColors = {
    default: 'bg-blue-400/20',
    filled: 'bg-blue-400/20',
    outlined: 'bg-blue-400/15',
    cosmic: 'bg-gradient-to-r from-blue-400/30 to-purple-400/30',
  };

  return {
    container: baseStyles.container,
    label: baseStyles.label,
    inputContainer: baseStyles.inputContainer,
    input: `${baseStyles.input} ${sizeStyles[size].input} ${variantStyles[variant]}`,
    icon: `${baseStyles.icon} ${sizeStyles[size].icon}`,
    iconStart: `${baseStyles.icon} ${sizeStyles[size].icon} ${sizeStyles[size].iconStart}`,
    iconEnd: `${baseStyles.icon} ${sizeStyles[size].icon} ${sizeStyles[size].iconEnd}`,
    inputWithStartIcon: sizeStyles[size].inputWithStartIcon,
    inputWithEndIcon: sizeStyles[size].inputWithEndIcon,
    helperText: baseStyles.helperText,
    glow: `${baseStyles.glow} ${glowColors[variant]}`,
  };
};