import React from 'react';

export type CardVariant = 'default' | 'elevated' | 'outlined' | 'glass' | 'cosmic';
export type CardSize = 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Card visual variant */
  variant?: CardVariant;
  
  /** Card size */
  size?: CardSize;
  
  /** Whether the card is interactive (hoverable) */
  interactive?: boolean;
  
  /** Whether to show cosmic glow effect */
  glowing?: boolean;
  
  /** Card header content */
  header?: React.ReactNode;
  
  /** Card footer content */
  footer?: React.ReactNode;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Card content */
  children?: React.ReactNode;
}

export interface CardStyleProps {
  variant: CardVariant;
  size: CardSize;
  interactive: boolean;
  glowing: boolean;
}