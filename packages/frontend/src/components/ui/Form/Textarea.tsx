'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { TextareaProps } from './Form.types';
import { getFormControlStyles } from './Form.styles';

/**
 * Celestial Textarea Component with cosmic glow effects
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({
    variant = 'default',
    size = 'md',
    label,
    helperText,
    error = false,
    rows = 4,
    resizable = true,
    disabled = false,
    containerClassName = '',
    className = '',
    onFocus,
    onBlur,
    ...props
  }, ref) => {
    const [focused, setFocused] = useState(false);
    
    const styles = getFormControlStyles({ 
      variant, 
      size, 
      error, 
      disabled, 
      focused 
    });

    const handleFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      setFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
      setFocused(false);
      onBlur?.(e);
    };

    // Build textarea classes
    const textareaClasses = [
      styles.input.replace(/h-\d+/, ''), // Remove height classes
      `py-${size === 'sm' ? '2' : size === 'md' ? '3' : '4'}`, // Add vertical padding
      !resizable ? 'resize-none' : 'resize-y',
      className
    ].filter(Boolean).join(' ');

    return (
      <div className={`${styles.container} ${containerClassName}`}>
        {/* Label */}
        {label && (
          <label className={styles.label}>
            {label}
          </label>
        )}

        {/* Textarea Container */}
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

          {/* Textarea Field */}
          <motion.textarea
            ref={ref}
            rows={rows}
            className={textareaClasses}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            animate={{
              scale: focused ? 1.01 : 1,
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            {...(props as any)}
          />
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

Textarea.displayName = 'Textarea';

export default Textarea;