/**
 * Player Passport and Achievement Types
 */

export interface PlayerPassport {
  id: string;                    // Wallet address
  passportId: string;           // NFT token ID
  stamps: Stamp[];              // Achievement history
  stats: PlayerStats;           // Aggregated statistics
  gameHistory: GameHistory[];   // Games played
  createdAt: Date;
  updatedAt: Date;
}

export interface Stamp {
  id: string;
  playerId: string;
  gameId: string;
  achievementType: string;      // "level_reached", "boss_defeated", etc.
  value: string;                // "50", "dragon_king", etc.
  metadata?: string;            // Additional context
  timestamp: Date;
  verified: boolean;            // Blockchain verification status
}

export interface StampData {
  game_id: string;
  achievement_type: string;
  value: string;
  metadata?: string;
  timestamp: number;
}

export interface PlayerStats {
  totalAchievements: number;
  gamesPlayed: number;
  rarityBreakdown: {
    common: number;
    rare: number;
    epic: number;
    legendary: number;
  };
  categoryBreakdown: {
    [category: string]: number;
  };
  firstAchievement: Date;
  lastActivity: Date;
}

export interface GameHistory {
  id: string;
  playerId: string;
  gameId: string;
  firstPlayed: Date;
  lastPlayed: Date;
  totalStamps: number;
}

export interface OnChainPassport {
  passport_id: string;
  stamps: OnChainStamp[];
  created_at: number;
}

export interface OnChainStamp {
  game_id: string;
  achievement_type: string;
  value: string;
  metadata?: string;
  timestamp: number;
}