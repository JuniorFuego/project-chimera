'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Constellation } from './Constellation';
import { ConstellationViewportProps, Star, Constellation as ConstellationType } from './Constellation.types';

/**
 * Constellation Viewport Component
 * 
 * A container that can display multiple constellations with background stars
 * and interactive features like zooming and panning.
 */
export const ConstellationViewport: React.FC<ConstellationViewportProps> = ({
  constellations,
  width = 800,
  height = 600,
  interactive = true,
  animated = true,
  showBackground = true,
  backgroundStars = 100,
  className = '',
}) => {
  const [backgroundStarField, setBackgroundStarField] = useState<Star[]>([]);
  const [selectedConstellation, setSelectedConstellation] = useState<string | null>(null);

  // Generate random background stars
  useEffect(() => {
    if (showBackground) {
      const stars: Star[] = [];
      for (let i = 0; i < backgroundStars; i++) {
        stars.push({
          id: `bg-star-${i}`,
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 2 + 0.5,
          brightness: Math.random() * 0.6 + 0.2,
          color: ['#ffffff', '#cce7ff', '#ffcc99', '#ffdddd'][Math.floor(Math.random() * 4)],
          pulseSpeed: Math.random() > 0.95 ? Math.random() * 3 + 2 : undefined,
        });
      }
      setBackgroundStarField(stars);
    }
  }, [showBackground, backgroundStars, width, height]);

  const handleConstellationHover = (constellation: ConstellationType) => {
    setSelectedConstellation(constellation.id);
  };

  return (
    <div 
      className={`relative bg-gray-950 rounded-xl overflow-hidden border border-gray-800/50 ${className}`}
      style={{ width, height }}
    >
      {/* Cosmic background gradient */}
      <div className="absolute inset-0 bg-gradient-radial from-blue-900/10 via-purple-900/5 to-transparent" />
      
      {/* Background star field */}
      {showBackground && (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0"
        >
          <defs>
            <radialGradient id="bgStarGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.6)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
            </radialGradient>
          </defs>
          
          <g className="background-stars">
            {backgroundStarField.map((star, index) => (
              <motion.g key={star.id}>
                {/* Subtle glow */}
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={star.size * 1.5}
                  fill="url(#bgStarGlow)"
                  opacity={0.3}
                />
                
                {/* Star */}
                <motion.circle
                  cx={star.x}
                  cy={star.y}
                  r={star.size}
                  fill={star.color}
                  opacity={star.brightness}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ 
                    delay: index * 0.01, 
                    duration: 0.5 
                  }}
                />

                {/* Twinkling animation for special stars */}
                {star.pulseSpeed && animated && (
                  <motion.circle
                    cx={star.x}
                    cy={star.y}
                    r={star.size * 0.8}
                    fill={star.color}
                    animate={{
                      opacity: [0.2, 0.8, 0.2],
                    }}
                    transition={{
                      duration: star.pulseSpeed,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  />
                )}
              </motion.g>
            ))}
          </g>
        </svg>
      )}

      {/* Constellation grid */}
      <div className="relative z-10 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {constellations.map((constellation, index) => (
            <motion.div
              key={constellation.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <Constellation
                constellation={constellation}
                width={250}
                height={200}
                interactive={interactive}
                animated={animated}
                showName={true}
                showStarLabels={false}
                onHover={handleConstellationHover}
                className={`transition-all duration-300 ${
                  selectedConstellation === constellation.id 
                    ? 'ring-2 ring-blue-400/50 shadow-lg shadow-blue-500/20' 
                    : 'hover:ring-1 hover:ring-gray-600/50'
                }`}
              />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Navigation overlay */}
      {interactive && (
        <div className="absolute top-4 right-4 flex gap-2">
          <motion.button
            className="p-2 bg-gray-800/80 border border-gray-600/50 rounded-lg backdrop-blur-sm text-gray-300 hover:text-white transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            title="Reset view"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </motion.button>
        </div>
      )}

      {/* Info panel */}
      {selectedConstellation && (
        <motion.div
          className="absolute bottom-4 left-4 right-4 bg-gray-800/90 border border-gray-600/50 rounded-lg p-4 backdrop-blur-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
        >
          {(() => {
            const constellation = constellations.find(c => c.id === selectedConstellation);
            return constellation ? (
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-white font-semibold">{constellation.name}</h3>
                  <p className="text-gray-400 text-sm mt-1">
                    {constellation.stars.length} stars, {constellation.connections.length} connections
                  </p>
                </div>
                <button
                  onClick={() => setSelectedConstellation(null)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : null;
          })()}
        </motion.div>
      )}
    </div>
  );
};

export default ConstellationViewport;