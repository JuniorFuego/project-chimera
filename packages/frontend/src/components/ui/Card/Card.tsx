'use client';

import React from 'react';
import { motion, MotionProps } from 'framer-motion';
import { theme } from '@/styles/design-tokens';
import { CardProps } from './Card.types';
import { getCardStyles } from './Card.styles';

/**
 * Celestial Card Component with cosmic glow effects and smooth animations
 * 
 * Features:
 * - Multiple variants (default, elevated, outlined, glass, cosmic)
 * - Animated glow effects and hover states
 * - Flexible header, body, and footer sections
 * - Glass morphism and cosmic gradient effects
 * - Full accessibility support
 */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({
    children,
    header,
    footer,
    variant = 'default',
    size = 'md',
    interactive = false,
    glowing = false,
    className = '',
    onClick,
    ...props
  }, ref) => {
    const styles = getCardStyles({ variant, size, interactive, glowing });

    // Animation variants for the card
    const cardVariants = {
      initial: { scale: 1, y: 0 },
      hover: interactive ? {
        scale: 1.02,
        y: -4,
        transition: { 
          duration: 0.2, 
          ease: 'easeOut',
          type: 'spring',
          stiffness: 300,
          damping: 20
        }
      } : {},
    };

    // Glow animation variants
    const glowVariants = {
      initial: { opacity: 0, scale: 0.95 },
      hover: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.3, ease: 'easeOut' }
      },
    };

    return (
      <motion.div
        ref={ref}
        className={`${styles.base} ${styles.variant} ${className}`}
        onClick={onClick}
        variants={cardVariants}
        initial="initial"
        whileHover={interactive ? "hover" : "initial"}
        {...(props as any)}
      >
        {/* Background glow effect */}
        {(interactive || glowing) && (
          <motion.div
            className={styles.glow}
            variants={glowVariants}
            initial="initial"
            whileHover={interactive ? "hover" : glowing ? "hover" : "initial"}
          />
        )}
        
        {/* Card content */}
        <div className={styles.content}>
          {header && (
            <div className={styles.header}>
              {header}
            </div>
          )}
          
          <div className={styles.body}>
            {children}
          </div>
          
          {footer && (
            <div className={styles.footer}>
              {footer}
            </div>
          )}
        </div>

        {/* Cosmic particle overlay for cosmic variant */}
        {variant === 'cosmic' && (
          <CosmicParticles />
        )}
      </motion.div>
    );
  }
);

Card.displayName = 'Card';

/**
 * Cosmic Particles Overlay Component
 */
const CosmicParticles: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Animated particles */}
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-blue-400 rounded-full opacity-30"
          style={{
            left: `${20 + i * 30}%`,
            top: `${30 + i * 20}%`,
          }}
          animate={{
            scale: [0.5, 1, 0.5],
            opacity: [0.2, 0.5, 0.2],
            x: [0, 10, 0],
            y: [0, -5, 0],
          }}
          transition={{
            duration: 3 + i,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: i * 0.5,
          }}
        />
      ))}
      
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-blue-500/5 to-purple-500/5" />
    </div>
  );
};

export default Card;