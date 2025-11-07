'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of columns for different breakpoints */
  cols?: {
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  } | number;
  
  /** Gap between grid items */
  gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  
  /** Whether to enable animations for grid items */
  animated?: boolean;
  
  /** Animation delay between items */
  stagger?: number;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Grid content */
  children: React.ReactNode;
}

/**
 * Responsive Grid Component
 * 
 * Features:
 * - Mobile-first responsive column system
 * - Configurable gaps and spacing
 * - Staggered animations for grid items
 * - CSS Grid-based layout
 */
export const Grid: React.FC<GridProps> = ({
  cols = { xs: 1, sm: 2, md: 3, lg: 4 },
  gap = 'md',
  animated = false,
  stagger = 0.1,
  className = '',
  children,
  ...props
}) => {
  // Gap classes
  const gapClasses = {
    none: 'gap-0',
    xs: 'gap-2',
    sm: 'gap-4',
    md: 'gap-6',
    lg: 'gap-8',
    xl: 'gap-12',
  };

  // Build column classes
  const getColumnClasses = () => {
    if (typeof cols === 'number') {
      return `grid-cols-${cols}`;
    }
    
    const classes = [];
    if (cols.xs) classes.push(`grid-cols-${cols.xs}`);
    if (cols.sm) classes.push(`sm:grid-cols-${cols.sm}`);
    if (cols.md) classes.push(`md:grid-cols-${cols.md}`);
    if (cols.lg) classes.push(`lg:grid-cols-${cols.lg}`);
    if (cols.xl) classes.push(`xl:grid-cols-${cols.xl}`);
    
    return classes.join(' ');
  };

  // Build grid classes
  const gridClasses = [
    'grid',
    getColumnClasses(),
    gapClasses[gap],
    className
  ].filter(Boolean).join(' ');

  // Animation variants for grid container
  const gridVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: 0.1
      }
    }
  };

  // Animation variants for grid items
  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: 'easeOut'
      }
    }
  };

  if (animated) {
    return (
      <motion.div
        className={gridClasses}
        variants={gridVariants}
        initial="hidden"
        animate="visible"
        {...(props as any)}
      >
        {React.Children.map(children, (child, index) => (
          <motion.div
            key={index}
            variants={itemVariants}
          >
            {child}
          </motion.div>
        ))}
      </motion.div>
    );
  }

  return (
    <div className={gridClasses} {...props}>
      {children}
    </div>
  );
};

export default Grid;