'use client';

import React, { useState, useId } from 'react';
import { motion } from 'framer-motion';
import { InputProps } from './Form.types';
import { getFormControlStyles } from './Form.styles';

/**
 * Celestial Input Component with cosmic glow effects
 * 
 * Features:
 * - Multiple variants (default, filled, outlined, cosmic)
 * - Animated focus states with glow effects
 * - Icon support (start and end icons)
 * - Error states with validation styling
 * - Full accessibility support
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({
    variant = 'default',
    size = 'md',
    type = 'text',
    label,
    helperText,
    error = false,
    startIcon,
    endIcon,
    disabled = false,
    containerClassName = '',
    className = '',
    onFocus,
    onBlur,
    id,
    ...props
  }, ref) => {
    const [focused, setFocused] = useState(false);
    const generatedId = useId();
    
    // Use provided ID or generate a stable one
    const inputId = id || `input-${generatedId}`;
    
    const styles = getFormControlStyles({ 
      variant, 
      size, 
      error, 
      disabled, 
      focused 
    });

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setFocused(false);
      onBlur?.(e);
    };

    // Build input classes
    const inputClasses = [
      styles.input,
      startIcon ? styles.inputWithStartIcon : '',
      endIcon ? styles.inputWithEndIcon : '',
      className
    ].filter(Boolean).join(' ');

    return (
      <div className={`${styles.container} ${containerClassName}`}>
        {/* Label */}
        {label && (
          <label className={styles.label} htmlFor={inputId}>
            {label}
          </label>
        )}

        {/* Input Container */}
        <div className={styles.inputContainer}>
          {/* Glow Effect */}
          <motion.div
            className={styles.glow}
            animate={{
              opacity: focused && !error ? 0.5 : 0,
              scale: focused && !error ? 1 : 0.95,
            }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          />

          {/* Start Icon */}
          {startIcon && (
            <div className={styles.iconStart}>
              {startIcon}
            </div>
          )}

          {/* Input Field */}
          <motion.input
            ref={ref}
            id={inputId}
            type={type}
            className={inputClasses}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            animate={{
              scale: focused ? 1.01 : 1,
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            {...(props as any)}
          />

          {/* End Icon */}
          {endIcon && (
            <div className={styles.iconEnd}>
              {endIcon}
            </div>
          )}
        </div>

        {/* Helper Text */}
        {helperText && (
          <div className={styles.helperText}>
            {helperText}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;