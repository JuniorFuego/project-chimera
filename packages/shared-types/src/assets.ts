/**
 * Asset Schema and Registry Types
 */

export interface AssetSchema {
  gameId: string;
  assetType: string;            // "weapon", "character", "consumable"
  traits: TraitDefinition[];
  rarityLevels: string[];       // ["common", "rare", "epic", "legendary"]
  categories: string[];         // ["melee", "ranged", "magic"]
  version: number;              // Schema versioning
}

export interface TraitDefinition {
  name: string;                 // "elemental_affinity", "damage_type"
  traitType: TraitType;
  possibleValues?: string[];    // For enum-type traits
  description: string;
  universal: boolean;           // Can be understood by other games
}

export enum TraitType {
  String = "string",
  Number = "number",
  Boolean = "boolean",
  Enum = "enum",
  Array = "array",
}

export interface AssetSchemaRegistration {
  game_id: string;
  asset_type: string;
  schema: AssetSchema;
}