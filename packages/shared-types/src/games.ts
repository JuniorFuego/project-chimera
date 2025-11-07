/**
 * Game Registration and Metadata Types
 */

export interface Game {
  id: string;
  gameId: string;
  name: string;
  contractAddress: string;
  metadata: GameMetadata;
  active: boolean;
  assetSchemas: AssetSchema[];
  totalPlayers: number;
  createdAt: Date;
}

export interface GameMetadata {
  name: string;
  description: string;
  website?: string;
  logo?: string;
  category: string;
  tags: string[];
  version: string;
}

export interface GameRegistration {
  game_id: string;
  contract_address: string;
  metadata: GameMetadata;
}

// Import and re-export AssetSchema for convenience
import type { AssetSchema } from './assets';
export type { AssetSchema } from './assets';