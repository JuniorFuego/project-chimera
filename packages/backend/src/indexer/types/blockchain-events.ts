/**
 * Blockchain Event Types for Project Chimera
 */

export interface BlockchainEvent {
  type: string;
  blockHeight: bigint;
  txHash: string;
  eventData: any;
  timestamp: Date;
}

export interface StampAddedEvent {
  type: 'stamp_added';
  player: string;
  game_id: string;
  achievement_type: string;
  value: string;
  metadata?: string;
  timestamp: number;
  blockHeight: bigint;
  txHash: string;
}

export interface GameRegisteredEvent {
  type: 'game_registered';
  game_id: string;
  contract_address: string;
  metadata: GameMetadata;
  blockHeight: bigint;
  txHash: string;
}

export interface AssetSchemaRegisteredEvent {
  type: 'asset_schema_registered';
  game_id: string;
  asset_type: string;
  schema: AssetSchemaData;
  blockHeight: bigint;
  txHash: string;
}

export interface RuleCreatedEvent {
  type: 'rule_created';
  rule_id: string;
  game_id: string;
  conditions: ConditionData[];
  description: string;
  blockHeight: bigint;
  txHash: string;
}

export interface GameMetadata {
  name: string;
  description?: string;
  website?: string;
  logo?: string;
  [key: string]: any;
}

export interface AssetSchemaData {
  traits: TraitDefinition[];
  rarity_levels: string[];
  categories: string[];
}

export interface TraitDefinition {
  name: string;
  trait_type: string;
  possible_values?: string[];
  description?: string;
}

export interface ConditionData {
  condition_type: string;
  target: string;
  operator: string;
  value: string;
  source_game?: string;
}

export type ChimeraBlockchainEvent = 
  | StampAddedEvent 
  | GameRegisteredEvent 
  | AssetSchemaRegisteredEvent 
  | RuleCreatedEvent;

export interface EventProcessingResult {
  success: boolean;
  error?: string;
  retryCount?: number;
}

export interface EventProcessingJob {
  event: ChimeraBlockchainEvent;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
}