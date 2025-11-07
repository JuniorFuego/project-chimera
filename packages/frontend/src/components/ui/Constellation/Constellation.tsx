'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ConstellationProps, Star, Connection } from './Constellation.types';

/**
 * Celestial Constellation Component
 * 
 * Features:
 * - SVG-based star visualization with animated connections
 * - Interactive hover and click states
 * - Animated star pulsing and connection drawing
 * - Responsive design with cosmic styling
 */
export const Constellation: React.FC<ConstellationProps> = ({
  constellation,
  width = 400,
  height = 300,
  interactive = true,
  animated = true,
  showName = true,
  showStarLabels = false,
  onStarClick,
  onHover,
  className = '',
  'data-testid': testId,
}) => {
  const [hoveredStar, setHoveredStar] = useState<string | null>(null);

  const handleStarClick = (star: Star) => {
    if (interactive && onStarClick) {
      onStarClick(star);
    }
  };

  const handleStarHover = (starId: string | null) => {
    if (interactive) {
      setHoveredStar(starId);
      if (onHover && starId) {
        onHover(constellation);
      }
    }
  };

  // Animation variants for connections
  const connectionVariants = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: (i: number) => ({
      pathLength: 1,
      opacity: 0.6,
      transition: {
        pathLength: { 
          delay: i * 0.2, 
          duration: 1.5, 
          ease: "easeInOut" 
        },
        opacity: { 
          delay: i * 0.2, 
          duration: 0.5 
        }
      }
    })
  };

  // Animation variants for stars
  const starVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: (i: number) => ({
      scale: 1,
      opacity: 1,
      transition: {
        delay: i * 0.1,
        duration: 0.5,
        ease: "easeOut"
      }
    }),
    hover: {
      scale: 1.5,
      transition: { duration: 0.2 }
    }
  };

  // Find star by id
  const findStar = (id: string): Star | undefined => {
    return constellation.stars.find(star => star.id === id);
  };

  // Generate path string for connection
  const getConnectionPath = (connection: Connection): string => {
    const fromStar = findStar(connection.from);
    const toStar = findStar(connection.to);
    
    if (!fromStar || !toStar) return '';
    
    return `M ${fromStar.x} ${fromStar.y} L ${toStar.x} ${toStar.y}`;
  };

  return (
    <div 
      className={`relative bg-gray-900/50 rounded-lg border border-gray-700/50 overflow-hidden ${className}`}
      style={{ width, height }}
      data-testid={testId}
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-purple-900/20" />
      
      {/* Constellation SVG */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        className="relative z-10"
      >
        {/* Define gradients and glows */}
        <defs>
          <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(59, 91, 255, 0.8)" />
            <stop offset="100%" stopColor="rgba(59, 91, 255, 0)" />
          </radialGradient>
          
          <radialGradient id="connectionGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(211, 85, 255, 0.6)" />
            <stop offset="100%" stopColor="rgba(211, 85, 255, 0)" />
          </radialGradient>

          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Render connections first (behind stars) */}
        <g className="connections">
          {constellation.connections.map((connection, index) => {
            const opacity = hoveredStar 
              ? (connection.from === hoveredStar || connection.to === hoveredStar ? 1 : 0.3)
              : 0.6;
            
            return (
              <motion.path
                key={`${connection.from}-${connection.to}`}
                d={getConnectionPath(connection)}
                stroke="url(#connectionGlow)"
                strokeWidth={connection.strength * 2}
                fill="none"
                opacity={opacity}
                filter="url(#glow)"
                variants={animated ? connectionVariants : undefined}
                initial={animated ? "hidden" : "visible"}
                animate="visible"
                custom={index}
                className="transition-opacity duration-300"
              />
            );
          })}
        </g>

        {/* Render stars */}
        <g className="stars">
          {constellation.stars.map((star, index) => (
            <g key={star.id}>
              {/* Star glow effect */}
              <motion.circle
                cx={star.x}
                cy={star.y}
                r={star.size * 3}
                fill="url(#starGlow)"
                opacity={0.4}
                variants={animated ? starVariants : undefined}
                initial={animated ? "hidden" : "visible"}
                animate={hoveredStar === star.id ? "hover" : "visible"}
                custom={index}
              />
              
              {/* Main star */}
              <motion.circle
                cx={star.x}
                cy={star.y}
                r={star.size}
                fill={star.color}
                opacity={star.brightness}
                filter="url(#glow)"
                className={interactive ? "cursor-pointer" : ""}
                data-testid="constellation-star"
                variants={animated ? starVariants : undefined}
                initial={animated ? "hidden" : "visible"}
                animate={hoveredStar === star.id ? "hover" : "visible"}
                whileHover={interactive ? { scale: 1.3 } : undefined}
                whileTap={interactive ? { scale: 1.1 } : undefined}
                custom={index}
                onMouseEnter={() => handleStarHover(star.id)}
                onMouseLeave={() => handleStarHover(null)}
                onClick={() => handleStarClick(star)}
              />

              {/* Star label */}
              {showStarLabels && (
                <motion.text
                  x={star.x}
                  y={star.y - star.size - 8}
                  textAnchor="middle"
                  className="text-xs font-medium fill-gray-300 pointer-events-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: hoveredStar === star.id ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {star.id}
                </motion.text>
              )}

              {/* Animated pulses for special stars */}
              {star.pulseSpeed && animated && (
                <motion.circle
                  cx={star.x}
                  cy={star.y}
                  r={star.size}
                  fill="none"
                  stroke={star.color}
                  strokeWidth="1"
                  opacity="0.6"
                  animate={{
                    r: [star.size, star.size * 2.5, star.size],
                    opacity: [0.6, 0, 0.6],
                  }}
                  transition={{
                    duration: star.pulseSpeed,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
              )}
            </g>
          ))}
        </g>
      </svg>

      {/* Constellation name overlay */}
      {showName && (
        <motion.div
          className="absolute bottom-4 left-4 text-white/80 font-medium"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <h3 className="text-lg font-space">{constellation.name}</h3>
          {constellation.description && (
            <p className="text-sm text-gray-400 mt-1 max-w-48">
              {constellation.description}
            </p>
          )}
        </motion.div>
      )}

      {/* Hover tooltip */}
      {interactive && hoveredStar && (
        <motion.div
          className="absolute top-4 right-4 bg-gray-800/90 border border-gray-600/50 rounded-lg p-3 backdrop-blur-sm"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-sm text-white font-medium">
            Star: {hoveredStar}
          </div>
          {(() => {
            const star = findStar(hoveredStar);
            return star && (
              <div className="text-xs text-gray-400 mt-1">
                Brightness: {Math.round(star.brightness * 100)}%
              </div>
            );
          })()}
        </motion.div>
      )}
    </div>
  );
};

export default Constellation;