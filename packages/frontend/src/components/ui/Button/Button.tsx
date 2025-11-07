'use client';

import React from 'react';
import { motion, MotionProps } from 'framer-motion';
import { theme } from '@/styles/design-tokens';
import { ButtonProps, ButtonVariant, ButtonSize } from './Button.types';
import { getButtonStyles } from './Button.styles';

/**
 * Celestial Button Component with cosmic glow effects and smooth animations
 * 
 * Features:
 * - Multiple variants (primary, secondary, ghost, outline)
 * - Animated glow effects on hover and focus
 * - Smooth transitions and micro-interactions
 * - Full accessibility support
 * - Loading states with cosmic spinner
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    children,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    startIcon,
    endIcon,
    className = '',
    onClick,
    ...props
  }, ref) => {
    const styles = getButtonStyles({ variant, size, disabled, loading });

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!disabled && !loading && onClick) {
        onClick(e);
      }
    };

    // Animation variants for the button
    const buttonVariants = {
      initial: { scale: 1 },
      hover: { 
        scale: 1.02,
        transition: { duration: 0.15, ease: 'easeOut' }
      },
      tap: { 
        scale: 0.98,
        transition: { duration: 0.1, ease: 'easeInOut' }
      },
    };

    // Glow animation variants
    const glowVariants = {
      initial: { opacity: 0, scale: 0.8 },
      hover: { 
        opacity: 1, 
        scale: 1,
        transition: { duration: 0.3, ease: 'easeOut' }
      },
    };

    return (
      <motion.button
        ref={ref}
        className={`${styles.base} ${styles.variant} ${styles.size} ${className}`}
        onClick={handleClick}
        disabled={disabled || loading}
        variants={buttonVariants}
        initial="initial"
        whileHover={!disabled && !loading ? "hover" : "initial"}
        whileTap={!disabled && !loading ? "tap" : "initial"}
        {...(props as any)}
      >
        {/* Background glow effect */}
        <motion.div
          className={styles.glow}
          variants={glowVariants}
          initial="initial"
          whileHover={!disabled && !loading ? "hover" : "initial"}
        />
        
        {/* Button content */}
        <span className={styles.content}>
          {loading ? (
            <CosmicSpinner size={size} />
          ) : (
            <>
              {startIcon && (
                <span className={styles.iconStart}>
                  {startIcon}
                </span>
              )}
              
              <span className={styles.text}>
                {children}
              </span>
              
              {endIcon && (
                <span className={styles.iconEnd}>
                  {endIcon}
                </span>
              )}
            </>
          )}
        </span>
      </motion.button>
    );
  }
);

Button.displayName = 'Button';

/**
 * Cosmic Loading Spinner Component
 */
const CosmicSpinner: React.FC<{ size: ButtonSize }> = ({ size }) => {
  const spinnerSize: string = {
    sm: '14px',
    md: '16px', 
    lg: '18px',
    xl: '20px',
  }[size] || '16px';

  return (
    <motion.div
      className="cosmic-spinner"
      style={{
        width: spinnerSize,
        height: spinnerSize,
        border: '2px solid transparent',
        borderTop: `2px solid ${theme.colors.accent.cosmic}`,
        borderRadius: '50%',
      }}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: 'linear',
      }}
    />
  );
};

export default Button;