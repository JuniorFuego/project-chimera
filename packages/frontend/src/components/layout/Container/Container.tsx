'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Container size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  
  /** Whether to center the container */
  centered?: boolean;
  
  /** Additional padding */
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  
  /** Whether to enable animations */
  animated?: boolean;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Container content */
  children: React.ReactNode;
}

/**
 * Responsive Container Component
 * 
 * Features:
 * - Multiple size variants for different breakpoints
 * - Centered or full-width layouts
 * - Configurable padding levels
 * - Optional entrance animations
 * - Mobile-first responsive design
 */
export const Container: React.FC<ContainerProps> = ({
  size = 'lg',
  centered = true,
  padding = 'md',
  animated = false,
  className = '',
  children,
  ...props
}) => {
  // Container size classes
  const sizeClasses = {
    sm: 'max-w-sm',      // 384px
    md: 'max-w-2xl',     // 672px
    lg: 'max-w-6xl',     // 1152px
    xl: 'max-w-7xl',     // 1280px
    full: 'max-w-none',  // No max width
  };

  // Padding classes
  const paddingClasses = {
    none: '',
    sm: 'px-4 py-2',
    md: 'px-6 py-4',
    lg: 'px-8 py-6',
    xl: 'px-12 py-8',
  };

  // Build container classes
  const containerClasses = [
    'w-full',
    sizeClasses[size],
    centered ? 'mx-auto' : '',
    paddingClasses[padding],
    className
  ].filter(Boolean).join(' ');

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: 'easeOut'
      }
    }
  };

  if (animated) {
    return (
      <motion.div
        className={containerClasses}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        {...(props as any)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={containerClasses} {...props}>
      {children}
    </div>
  );
};

export default Container;