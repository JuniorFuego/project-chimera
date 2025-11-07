'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Direction of the stack */
  direction?: 'vertical' | 'horizontal';
  
  /** Spacing between stack items */
  spacing?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  
  /** Alignment of stack items */
  align?: 'start' | 'center' | 'end' | 'stretch';
  
  /** Justification of stack items */
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  
  /** Whether items should wrap */
  wrap?: boolean;
  
  /** Whether to enable animations */
  animated?: boolean;
  
  /** Animation delay between items */
  stagger?: number;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Stack content */
  children: React.ReactNode;
}

/**
 * Flexible Stack Component
 * 
 * Features:
 * - Vertical or horizontal stacking
 * - Configurable spacing and alignment
 * - Responsive design with wrap support
 * - Staggered animations for stack items
 * - Flexbox-based layout
 */
export const Stack: React.FC<StackProps> = ({
  direction = 'vertical',
  spacing = 'md',
  align = 'stretch',
  justify = 'start',
  wrap = false,
  animated = false,
  stagger = 0.1,
  className = '',
  children,
  ...props
}) => {
  // Direction classes
  const directionClasses = {
    vertical: 'flex-col',
    horizontal: 'flex-row',
  };

  // Spacing classes
  const spacingClasses = {
    none: 'gap-0',
    xs: 'gap-1',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
    xl: 'gap-8',
  };

  // Alignment classes
  const alignClasses = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch',
  };

  // Justification classes
  const justifyClasses = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
    evenly: 'justify-evenly',
  };

  // Build stack classes
  const stackClasses = [
    'flex',
    directionClasses[direction],
    spacingClasses[spacing],
    alignClasses[align],
    justifyClasses[justify],
    wrap ? 'flex-wrap' : '',
    className
  ].filter(Boolean).join(' ');

  // Animation variants for stack container
  const stackVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: 0.1
      }
    }
  };

  // Animation variants for stack items
  const itemVariants = {
    hidden: { 
      opacity: 0, 
      x: direction === 'horizontal' ? -20 : 0,
      y: direction === 'vertical' ? 20 : 0
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: 0.4,
        ease: 'easeOut'
      }
    }
  };

  if (animated) {
    return (
      <motion.div
        className={stackClasses}
        variants={stackVariants}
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
    <div className={stackClasses} {...props}>
      {children}
    </div>
  );
};

export default Stack;