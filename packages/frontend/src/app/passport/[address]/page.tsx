'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Head from 'next/head';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Constellation, ConstellationViewport } from '@/components/ui/Constellation';
import { 
  PlayerPassport, 
  Stamp, 
  PlayerStats,
  GameHistory 
} from '@chimera/shared-types';

/**
 * Player Passport Page - Dynamic route for viewing player achievements
 * 
 * Features:
 * - Constellation visualization of achievements
 * - Interactive achievement details
 * - Social sharing capabilities
 * - Achievement filtering and search
 * - Responsive mobile-first design
 */
export default function PassportPage() {
  const params = useParams();
  const walletAddress = params.address as string;
  
  const [passport, setPassport] = useState<PlayerPassport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState<Stamp | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data for demonstration (replace with actual SDK calls)
  useEffect(() => {
    const fetchPassport = async () => {
      try {
        setLoading(true);
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mock passport data
        const mockPassport: PlayerPassport = {
          id: walletAddress,
          passportId: 'chimera_passport_001',
          stamps: [
            {
              id: 'stamp_001',
              playerId: walletAddress,
              gameId: 'stellar_conquest',
              achievementType: 'level_reached',
              value: '50',
              metadata: JSON.stringify({ 
                title: 'Stellar Commander', 
                description: 'Reached level 50 in Stellar Conquest',
                rarity: 'epic',
                category: 'progression'
              }),
              timestamp: new Date('2024-01-15'),
              verified: true
            },
            {
              id: 'stamp_002',
              playerId: walletAddress,
              gameId: 'nebula_raiders',
              achievementType: 'boss_defeated',
              value: 'cosmic_serpent',
              metadata: JSON.stringify({ 
                title: 'Serpent Slayer', 
                description: 'Defeated the Cosmic Serpent boss',
                rarity: 'legendary',
                category: 'combat'
              }),
              timestamp: new Date('2024-02-10'),
              verified: true
            },
            {
              id: 'stamp_003',
              playerId: walletAddress,
              gameId: 'galactic_miners',
              achievementType: 'resources_collected',
              value: '1000000',
              metadata: JSON.stringify({ 
                title: 'Galactic Tycoon', 
                description: 'Collected 1 million cosmic crystals',
                rarity: 'rare',
                category: 'collection'
              }),
              timestamp: new Date('2024-03-05'),
              verified: true
            },
            {
              id: 'stamp_004',
              playerId: walletAddress,
              gameId: 'void_explorers',
              achievementType: 'areas_discovered',
              value: '25',
              metadata: JSON.stringify({ 
                title: 'Void Walker', 
                description: 'Discovered 25 uncharted void regions',
                rarity: 'epic',
                category: 'exploration'
              }),
              timestamp: new Date('2024-03-20'),
              verified: true
            }
          ],
          stats: {
            totalAchievements: 4,
            gamesPlayed: 4,
            rarityBreakdown: {
              common: 0,
              rare: 1,
              epic: 2,
              legendary: 1
            },
            categoryBreakdown: {
              progression: 1,
              combat: 1,
              collection: 1,
              exploration: 1
            },
            firstAchievement: new Date('2024-01-15'),
            lastActivity: new Date('2024-03-20')
          },
          gameHistory: [
            {
              id: 'history_001',
              playerId: walletAddress,
              gameId: 'stellar_conquest',
              firstPlayed: new Date('2024-01-10'),
              lastPlayed: new Date('2024-01-15'),
              totalStamps: 1
            },
            {
              id: 'history_002',
              playerId: walletAddress,
              gameId: 'nebula_raiders',
              firstPlayed: new Date('2024-02-01'),
              lastPlayed: new Date('2024-02-10'),
              totalStamps: 1
            }
          ],
          createdAt: new Date('2024-01-10'),
          updatedAt: new Date('2024-03-20')
        };
        
        setPassport(mockPassport);
      } catch (err) {
        setError('Failed to load passport data');
        console.error('Error fetching passport:', err);
      } finally {
        setLoading(false);
      }
    };

    if (walletAddress) {
      fetchPassport();
    }
  }, [walletAddress]);

  // Convert achievements to constellation format
  const achievementConstellation = passport ? {
    id: 'player_achievements',
    name: `${passport.id.slice(0, 8)}...${passport.id.slice(-6)} Achievements`,
    description: `${passport.stats.totalAchievements} achievements across ${passport.stats.gamesPlayed} games`,
    stars: passport.stamps.map((stamp, index) => {
      const metadata = stamp.metadata ? JSON.parse(stamp.metadata) : {};
      const rarityColors: Record<string, string> = {
        common: '#9ca3af',
        rare: '#3b82f6',
        epic: '#8b5cf6',
        legendary: '#f59e0b'
      };
      
      return {
        id: stamp.id,
        x: 100 + (index % 3) * 150 + Math.random() * 50,
        y: 100 + Math.floor(index / 3) * 120 + Math.random() * 30,
        size: metadata.rarity === 'legendary' ? 8 : metadata.rarity === 'epic' ? 6 : metadata.rarity === 'rare' ? 5 : 4,
        brightness: stamp.verified ? 0.9 : 0.5,
        color: rarityColors[metadata.rarity] || '#9ca3af',
        pulseSpeed: metadata.rarity === 'legendary' ? 2 : undefined
      };
    }),
    connections: passport.stamps.slice(0, -1).map((_, index) => ({
      from: passport.stamps[index].id,
      to: passport.stamps[index + 1].id,
      strength: 0.6
    }))
  } : null;

  const filteredStamps = passport?.stamps.filter(stamp => {
    const metadata = stamp.metadata ? JSON.parse(stamp.metadata) : {};
    const categoryMatch = filterCategory === 'all' || metadata.category === filterCategory;
    const searchMatch = searchQuery === '' || 
      metadata.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      metadata.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stamp.gameId.toLowerCase().includes(searchQuery.toLowerCase());
    
    return categoryMatch && searchMatch;
  }) || [];

  if (loading) {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="w-16 h-16 mx-auto border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
          <h2 className="text-xl font-semibold text-gray-300">Loading Passport...</h2>
          <p className="text-gray-500">Fetching achievements from the cosmos</p>
        </motion.div>
      </Container>
    );
  }

  if (error || !passport) {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <Card variant="outlined" className="max-w-md mx-auto text-center">
          <Stack direction="vertical" spacing="md" align="center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 19c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-300">Passport Not Found</h2>
            <p className="text-gray-500">
              {error || 'No passport found for this address'}
            </p>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </Stack>
        </Card>
      </Container>
    );
  }

  return (
    <Container size="full" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="xl">
        {/* Passport Header */}
        <motion.div
          className="text-center space-y-4"
          data-testid="passport-header"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            Cosmic Passport
          </h1>
          <p className="text-lg text-gray-400">
            {passport.id}
          </p>
          <div className="flex justify-center items-center gap-6 text-sm text-gray-500">
            <span>ID: {passport.passportId}</span>
            <span>•</span>
            <span>Created: {passport.createdAt.toLocaleDateString()}</span>
            <span>•</span>
            <span>Last Active: {passport.stats.lastActivity.toLocaleDateString()}</span>
          </div>
        </motion.div>

        {/* Achievement Overview Stats */}
        <Grid cols={{ xs: 2, md: 4 }} gap="md" animated data-testid="stats-grid">
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-2xl font-bold text-blue-400">{passport.stats.totalAchievements}</div>
              <div className="text-sm text-gray-400">Total Achievements</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-2xl font-bold text-purple-400">{passport.stats.gamesPlayed}</div>
              <div className="text-sm text-gray-400">Games Played</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-2xl font-bold text-yellow-400">{passport.stats.rarityBreakdown.legendary}</div>
              <div className="text-sm text-gray-400">Legendary</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-2xl font-bold text-green-400">
                {Math.round((passport.stats.rarityBreakdown.legendary + passport.stats.rarityBreakdown.epic) / passport.stats.totalAchievements * 100)}%
              </div>
              <div className="text-sm text-gray-400">Rare+ Rate</div>
            </Stack>
          </Card>
        </Grid>

        {/* Constellation Visualization */}
        {achievementConstellation && (
          <Card variant="cosmic" size="lg" glowing>
            <Stack direction="vertical" spacing="lg">
              <h2 className="text-2xl font-semibold text-center">Achievement Constellation</h2>
              <p className="text-gray-400 text-center">
                Your achievements mapped as a cosmic constellation. Each star represents a milestone in your gaming journey.
              </p>
              
              <div className="flex justify-center">
                <Constellation
                  constellation={achievementConstellation}
                  width={800}
                  height={400}
                  interactive={true}
                  animated={true}
                  showName={false}
                  data-testid="constellation-viewport"
                  onStarClick={(star) => {
                    const achievement = passport.stamps.find(s => s.id === star.id);
                    setSelectedAchievement(achievement || null);
                  }}
                />
              </div>
              
              <p className="text-xs text-gray-500 text-center">
                Click on stars to view achievement details • Legendary achievements pulse with cosmic energy
              </p>
            </Stack>
          </Card>
        )}

        {/* Achievement Filters and Search */}
        <Card variant="outlined" size="lg">
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold text-center">Browse Achievements</h2>
            
            {/* Search Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search achievements, games, or descriptions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 pl-12 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
              <svg 
                className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap gap-2">
              {['all', 'progression', 'combat', 'collection', 'exploration'].map((category) => (
                <Button
                  key={category}
                  variant={filterCategory === category ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setFilterCategory(category)}
                  className="capitalize"
                >
                  {category}
                  {category !== 'all' && (
                    <span className="ml-2 text-xs opacity-70">
                      ({passport?.stats.categoryBreakdown[category as keyof typeof passport.stats.categoryBreakdown] || 0})
                    </span>
                  )}
                </Button>
              ))}
            </div>

            {/* Achievement Grid */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-gray-400">
                  Showing {filteredStamps.length} of {passport?.stats.totalAchievements} achievements
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm">Sort by Date</Button>
                  <Button variant="ghost" size="sm">Sort by Rarity</Button>
                </div>
              </div>
              
              <Grid cols={{ xs: 1, md: 2, lg: 3 }} gap="md" data-testid="achievement-grid">
                {filteredStamps.map((stamp) => (
                  <AchievementCard
                    key={stamp.id}
                    achievement={stamp}
                    onClick={() => setSelectedAchievement(stamp)}
                  />
                ))}
              </Grid>
              
              {filteredStamps.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.5-.785-6.228-2.109l.228.228zM15 11.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
                  </svg>
                  <p>No achievements found matching your criteria</p>
                  <p className="text-sm mt-2">Try adjusting your search or filter settings</p>
                </div>
              )}
            </div>
          </Stack>
        </Card>

        {/* Achievement Details Modal/Card */}
        {selectedAchievement && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            data-testid="achievement-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedAchievement(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <AchievementDetailCard 
                achievement={selectedAchievement} 
                onClose={() => setSelectedAchievement(null)} 
              />
            </motion.div>
          </motion.div>
        )}
        
      </Stack>
    </Container>
  );
}

/**
 * Achievement Card Component with enhanced hover effects
 */
interface AchievementCardProps {
  achievement: Stamp;
  onClick: () => void;
}

const AchievementCard: React.FC<AchievementCardProps> = ({ achievement, onClick }) => {
  const metadata = achievement.metadata ? JSON.parse(achievement.metadata) : {};
  const [isHovered, setIsHovered] = useState(false);
  
  const rarityColors: Record<string, { border: string; glow: string; text: string }> = {
    common: { 
      border: 'border-gray-600', 
      glow: 'shadow-gray-500/20', 
      text: 'text-gray-400' 
    },
    rare: { 
      border: 'border-blue-600', 
      glow: 'shadow-blue-500/30', 
      text: 'text-blue-400' 
    },
    epic: { 
      border: 'border-purple-600', 
      glow: 'shadow-purple-500/30', 
      text: 'text-purple-400' 
    },
    legendary: { 
      border: 'border-yellow-600', 
      glow: 'shadow-yellow-500/40', 
      text: 'text-yellow-400' 
    }
  };

  const rarity = metadata.rarity || 'common';
  const colors = rarityColors[rarity];

  return (
    <motion.div
      className={`relative bg-gray-900/50 backdrop-blur-sm rounded-lg border-2 ${colors.border} cursor-pointer overflow-hidden group transition-all duration-300`}
      data-testid="achievement-card"
      onClick={onClick}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ 
        scale: 1.02,
        y: -5,
        boxShadow: `0 20px 40px ${colors.glow}`,
        borderColor: colors.text.replace('text-', '#')
      }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Rarity glow effect */}
      <motion.div
        className={`absolute inset-0 ${colors.glow} blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
        animate={{ 
          opacity: isHovered ? 0.3 : 0,
          scale: isHovered ? 1.1 : 1
        }}
      />
      
      {/* Legendary pulse effect */}
      {rarity === 'legendary' && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 via-transparent to-yellow-500/10"
          animate={{
            x: ['-100%', '200%']
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'linear'
          }}
        />
      )}
      
      <div className="relative p-6 space-y-4">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className={`px-2 py-1 rounded text-xs font-medium border ${colors.border} ${colors.text}`}>
            {rarity.toUpperCase()}
          </div>
          <motion.div
            className="text-2xl"
            animate={{ 
              rotate: isHovered ? 12 : 0,
              scale: isHovered ? 1.1 : 1
            }}
            transition={{ duration: 0.2 }}
          >
            🏆
          </motion.div>
        </div>
        
        {/* Content */}
        <div className="space-y-2">
          <h3 className="font-semibold text-white group-hover:text-blue-300 transition-colors">
            {metadata.title || achievement.achievementType}
          </h3>
          <p className="text-sm text-gray-400 line-clamp-2">
            {metadata.description || 'Achievement unlocked'}
          </p>
          <p className="text-xs text-gray-500 capitalize">
            {achievement.gameId.replace('_', ' ')} • {achievement.timestamp.toLocaleDateString()}
          </p>
        </div>
        
        {/* Progress indicator for epic+ achievements */}
        {(rarity === 'epic' || rarity === 'legendary') && (
          <motion.div
            className="h-1 bg-gray-700 rounded-full overflow-hidden"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            <motion.div
              className={`h-full rounded-full ${colors.text.replace('text-', 'bg-')}`}
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ delay: 0.4, duration: 0.8 }}
            />
          </motion.div>
        )}
        
        {/* Verification badge */}
        <div className="flex items-center justify-between">
          <span className={`text-xs ${achievement.verified ? 'text-green-400' : 'text-yellow-400'}`}>
            {achievement.verified ? '✓ Verified' : '⏳ Pending'}
          </span>
          <motion.div
            className="text-gray-400 group-hover:text-white transition-colors"
            animate={{ x: isHovered ? 5 : 0 }}
          >
            →
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

/**
 * Achievement Detail Card Component
 */
interface AchievementDetailCardProps {
  achievement: Stamp;
  onClose: () => void;
}

const AchievementDetailCard: React.FC<AchievementDetailCardProps> = ({ achievement, onClose }) => {
  const metadata = achievement.metadata ? JSON.parse(achievement.metadata) : {};
  const [isSharing, setIsSharing] = useState(false);
  
  const rarityColors: Record<string, string> = {
    common: 'text-gray-400 border-gray-600',
    rare: 'text-blue-400 border-blue-600',
    epic: 'text-purple-400 border-purple-600',
    legendary: 'text-yellow-400 border-yellow-600'
  };

  const rarityGradients: Record<string, string> = {
    common: 'from-gray-500/20 to-gray-600/20',
    rare: 'from-blue-500/20 to-blue-600/20',
    epic: 'from-purple-500/20 to-purple-600/20',
    legendary: 'from-yellow-500/20 to-yellow-600/20'
  };

  const handleShare = async () => {
    setIsSharing(true);
    
    const shareData = {
      title: `${metadata.title || achievement.achievementType} - Project Chimera`,
      text: `I just unlocked "${metadata.title}" in ${achievement.gameId.replace('_', ' ')}! Check out my cosmic achievements.`,
      url: window.location.href
    };

    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.title}\n\n${shareData.text}\n\n${shareData.url}`
        );
        // You could show a toast notification here
        alert('Achievement details copied to clipboard!');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    } finally {
      setIsSharing(false);
    }
  };

  const handleViewOnExplorer = () => {
    // Mock blockchain explorer URL
    const explorerUrl = `https://explorer.chimera.network/achievement/${achievement.id}`;
    window.open(explorerUrl, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, rotateX: -15 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 0.9, rotateX: 15 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <Card 
        variant="cosmic" 
        size="lg" 
        glowing 
        className={`max-w-md w-full border-2 ${rarityColors[metadata.rarity] || rarityColors.common} relative overflow-hidden`}
      >
        {/* Background gradient effect */}
        <div className={`absolute inset-0 bg-gradient-to-br ${rarityGradients[metadata.rarity] || rarityGradients.common} opacity-50`} />
        
        {/* Legendary sparkle effect */}
        {metadata.rarity === 'legendary' && (
          <>
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 bg-yellow-400 rounded-full"
                style={{
                  left: `${20 + i * 12}%`,
                  top: `${15 + (i % 2) * 10}%`
                }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0, 1, 0],
                  rotate: [0, 180, 360]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.3
                }}
              />
            ))}
          </>
        )}
        
        <div className="relative z-10">
          <Stack direction="vertical" spacing="lg">
            {/* Header */}
            <Stack direction="horizontal" justify="between" align="center">
              <motion.div 
                className={`px-3 py-1 rounded-full text-xs font-medium border ${rarityColors[metadata.rarity] || rarityColors.common}`}
                animate={{ 
                  boxShadow: metadata.rarity === 'legendary' 
                    ? ['0 0 0 rgba(245, 158, 11, 0.5)', '0 0 20px rgba(245, 158, 11, 0.8)', '0 0 0 rgba(245, 158, 11, 0.5)']
                    : undefined
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {metadata.rarity?.toUpperCase() || 'COMMON'}
              </motion.div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-gray-400 hover:text-white hover:bg-red-500/20 transition-colors"
              >
                ✕
              </Button>
            </Stack>

            {/* Achievement Icon and Title */}
            <div className="text-center">
              <motion.div 
                className={`w-20 h-20 mx-auto rounded-full border-4 ${rarityColors[metadata.rarity] || rarityColors.common} flex items-center justify-center text-2xl mb-4 relative`}
                animate={{ 
                  rotate: [0, 5, -5, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                {metadata.rarity === 'legendary' && (
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-yellow-400/30"
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
                🏆
              </motion.div>
              <motion.h3 
                className="text-xl font-semibold"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                {metadata.title || achievement.achievementType}
              </motion.h3>
              <motion.p 
                className="text-gray-400"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {metadata.description || 'Achievement unlocked'}
              </motion.p>
            </div>

            {/* Details */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Stack direction="vertical" spacing="sm">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Game:</span>
                  <span className="text-white capitalize font-medium">{achievement.gameId.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Type:</span>
                  <span className="text-white capitalize">{achievement.achievementType.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Value:</span>
                  <span className="text-white font-mono">{achievement.value}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Earned:</span>
                  <span className="text-white">{achievement.timestamp.toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Status:</span>
                  <span className={`flex items-center gap-1 ${achievement.verified ? 'text-green-400' : 'text-yellow-400'}`}>
                    {achievement.verified ? '✓' : '⏳'}
                    {achievement.verified ? 'On-chain' : 'Pending'}
                  </span>
                </div>
              </Stack>
            </motion.div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Stack direction="horizontal" spacing="sm">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={handleShare}
                  disabled={isSharing}
                  startIcon={isSharing ? '⏳' : '🔗'}
                >
                  {isSharing ? 'Sharing...' : 'Share'}
                </Button>
                <Button 
                  variant="primary" 
                  size="sm" 
                  className="flex-1"
                  onClick={handleViewOnExplorer}
                  startIcon="🔍"
                >
                  View on Explorer
                </Button>
              </Stack>
            </motion.div>
          </Stack>
        </div>
      </Card>
    </motion.div>
  );
};