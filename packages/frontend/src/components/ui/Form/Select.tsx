'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SelectProps } from './Form.types';
import { getFormControlStyles } from './Form.styles';

/**
 * Celestial Select Component with cosmic glow effects
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({
    variant = 'default',
    size = 'md',
    label,
    helperText,
    error = false,
    placeholder,
    options,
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

    const handleFocus = (e: React.FocusEvent<HTMLSelectElement>) => {
      setFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLSelectElement>) => {
      setFocused(false);
      onBlur?.(e);
    };

    // Build select classes with chevron styling
    const selectClasses = [
      styles.input,
      'appearance-none bg-no-repeat bg-right',
      'pr-10', // Extra padding for chevron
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

        {/* Select Container */}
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

          {/* Select Field */}
          <motion.select
            ref={ref}
            className={selectClasses}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            animate={{
              scale: focused ? 1.01 : 1,
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{
              backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
              backgroundPosition: 'right 12px center',
              backgroundSize: '16px 16px',
            }}
            {...(props as any)}
          >
            {placeholder && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option 
                key={option.value} 
                value={option.value}
                disabled={option.disabled}
                className="bg-gray-800 text-white"
              >
                {option.label}
              </option>
            ))}
          </motion.select>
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

Select.displayName = 'Select';

export default Select;