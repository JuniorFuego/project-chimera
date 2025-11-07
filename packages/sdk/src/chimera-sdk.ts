import { CosmWasmClient } from '@cosmjs/cosmwasm-stargate';
import { MsgExecuteContractEncodeObject } from '@cosmjs/cosmwasm-stargate';
import { GraphQLClient, gql } from 'graphql-request';
import {
  ChimeraConfig,
  PlayerPassport,
  OnChainPassport,
  StampData,
  RuleData,
  RuleEvaluationResult,
  GameRegistration,
  AssetSchemaRegistration,
  Game,
  AssetSchema,
  Rule,
  ChimeraError,
  ErrorCodes,
} from '@chimera/shared-types';

// Custom transaction message type
export interface ChimeraTransaction {
  typeUrl: string;
  value: {
    sender: string;
    contract: string;
    msg: any;
    funds: any[];
  };
}

export class ChimeraSDK {
  private cosmWasmClient: CosmWasmClient | null = null;
  private graphqlClient: GraphQLClient;
  private config: ChimeraConfig;

  constructor(config: ChimeraConfig) {
    this.config = config;
    this.graphqlClient = new GraphQLClient(config.graphqlEndpoint);
  }

  /**
   * Initialize the CosmWasm client connection
   */
  async connect(): Promise<void> {
    this.cosmWasmClient = await CosmWasmClient.connect(this.config.rpcEndpoint);
  }

  /**
   * Get the CosmWasm client, connecting if necessary
   */
  private async getCosmWasmClient(): Promise<CosmWasmClient> {
    if (!this.cosmWasmClient) {
      await this.connect();
    }
    return this.cosmWasmClient!;
  }

  /**
   * Passport operations for player identity management
   */
  passport = {
    /**
     * Get player passport data from the GraphQL indexer (fast off-chain read)
     */
    getData: async (walletAddress: string): Promise<PlayerPassport> => {
      try {
        const query = gql`
          query GetPlayer($id: String!) {
            player(id: $id) {
              id
              passportId
              stamps {
                id
                gameId
                achievementType
                value
                metadata
                timestamp
                verified
              }
              stats {
                totalAchievements
                gamesPlayed
                rarityBreakdown {
                  common
                  rare
                  epic
                  legendary
                }
                categoryBreakdown
                firstAchievement
                lastActivity
              }
              gameHistory {
                id
                gameId
                firstPlayed
                lastPlayed
                totalStamps
              }
              createdAt
              updatedAt
            }
          }
        `;
        
        const result: any = await this.graphqlClient.request(query, { id: walletAddress });
        
        if (!result.player) {
          throw new ChimeraError(
            `Player not found: ${walletAddress}`,
            ErrorCodes.NOT_FOUND
          );
        }
        
        return result.player;
      } catch (error) {
        if (error instanceof ChimeraError) throw error;
        
        throw new ChimeraError(
          'Failed to fetch player data from indexer',
          ErrorCodes.NETWORK_ERROR,
          error
        );
      }
    },

    /**
     * Get player passport data directly from smart contract (real-time on-chain read)
     */
    getOnChainData: async (walletAddress: string): Promise<OnChainPassport> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.chimeraId,
          { get_passport: { player: walletAddress } }
        );
        
        return result;
      } catch (error) {
        throw new ChimeraError(
          'Failed to fetch on-chain passport data',
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    },

    /**
     * Get specific stamps for a player, optionally filtered by game
     */
    getStamps: async (walletAddress: string, gameId?: string): Promise<OnChainPassport['stamps']> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.chimeraId,
          { 
            get_stamps: { 
              player: walletAddress,
              game_id: gameId 
            } 
          }
        );
        
        return result.stamps;
      } catch (error) {
        throw new ChimeraError(
          'Failed to fetch stamps from contract',
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    },
  };

  /**
   * Create transaction for adding a stamp to a player's passport
   * Note: This transaction must be signed and broadcast by a whitelisted game contract
   */
  createAddStampTx = (
    playerAddress: string,
    stampData: StampData,
    senderAddress: string = ''
  ): ChimeraTransaction => {
    // Validate stamp data (this will throw the specific error messages)
    this.validateStampData(stampData);

    return {
      typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
      value: {
        sender: senderAddress,
        contract: this.config.contracts.chimeraId,
        msg: {
          add_stamp: { 
            player: playerAddress,
            stamp_data: stampData 
          }
        },
        funds: []
      }
    };
  };

  /**
   * Rule evaluation and management operations
   */
  rules = {
    /**
     * Evaluate a rule for a specific player using IBC query
     */
    evaluate: async (ruleId: string, playerId: string): Promise<boolean> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.cScriptEngine,
          { 
            evaluate_rule: { 
              rule_id: ruleId, 
              player: playerId 
            } 
          }
        );
        
        return result.result;
      } catch (error) {
        throw new ChimeraError(
          `Failed to evaluate rule ${ruleId} for player ${playerId}`,
          ErrorCodes.RULE_EVALUATION_FAILED,
          error
        );
      }
    },

    /**
     * Evaluate a rule for a specific player with detailed result
     */
    evaluateDetailed: async (ruleId: string, playerId: string): Promise<RuleEvaluationResult> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.cScriptEngine,
          { 
            evaluate_rule_detailed: { 
              rule_id: ruleId, 
              player: playerId 
            } 
          }
        );
        
        return result;
      } catch (error) {
        throw new ChimeraError(
          `Failed to evaluate rule ${ruleId} for player ${playerId}`,
          ErrorCodes.RULE_EVALUATION_FAILED,
          error
        );
      }
    },

    /**
     * Get rule data from contract
     */
    getRule: async (ruleId: string): Promise<Rule> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.cScriptEngine,
          { get_rule: { rule_id: ruleId } }
        );
        
        return result;
      } catch (error) {
        throw new ChimeraError(
          `Failed to get rule ${ruleId}`,
          ErrorCodes.NOT_FOUND,
          error
        );
      }
    },

    /**
     * List all rules for a game
     */
    listGameRules: async (gameId: string): Promise<Rule[]> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.cScriptEngine,
          { list_game_rules: { game_id: gameId } }
        );
        
        return result.rules;
      } catch (error) {
        throw new ChimeraError(
          `Failed to list rules for game ${gameId}`,
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    },
  };

  /**
   * Game operations for registry management
   */
  games = {
    /**
     * Get game information from GraphQL indexer
     */
    getData: async (gameId: string): Promise<Game> => {
      try {
        const query = gql`
          query GetGame($gameId: String!) {
            gameByGameId(gameId: $gameId) {
              id
              gameId
              name
              contractAddress
              metadata {
                name
                description
                website
                logo
                category
                tags
                version
              }
              active
              totalPlayers
              createdAt
              assetSchemas {
                assetType
                traits {
                  name
                  traitType
                  possibleValues
                  description
                  universal
                }
                rarityLevels
                categories
                version
              }
            }
          }
        `;
        
        const result: any = await this.graphqlClient.request(query, { gameId });
        
        if (!result.gameByGameId) {
          throw new ChimeraError(
            `Game not found: ${gameId}`,
            ErrorCodes.NOT_FOUND
          );
        }
        
        return result.gameByGameId;
      } catch (error) {
        if (error instanceof ChimeraError) throw error;
        
        throw new ChimeraError(
          'Failed to fetch game data from indexer',
          ErrorCodes.NETWORK_ERROR,
          error
        );
      }
    },

    /**
     * Check if a game is whitelisted
     */
    isWhitelisted: async (contractAddress: string): Promise<boolean> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.chimeraRegistry,
          { is_game_whitelisted: { contract_address: contractAddress } }
        );
        
        return result.whitelisted;
      } catch (error) {
        throw new ChimeraError(
          'Failed to check game whitelist status',
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    },

    /**
     * List all registered games
     */
    listGames: async (limit: number = 50, startAfter?: string): Promise<Game[]> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.chimeraRegistry,
          { 
            list_games: { 
              limit,
              start_after: startAfter 
            } 
          }
        );
        
        return result.games;
      } catch (error) {
        throw new ChimeraError(
          'Failed to list games',
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    },
  };

  /**
   * Asset schema operations
   */
  assetSchemas = {
    /**
     * Get asset schema for a specific game and asset type
     */
    getSchema: async (gameId: string, assetType: string): Promise<AssetSchema> => {
      try {
        const client = await this.getCosmWasmClient();
        const result = await client.queryContractSmart(
          this.config.contracts.chimeraRegistry,
          { 
            get_asset_schema: { 
              game_id: gameId, 
              asset_type: assetType 
            } 
          }
        );
        
        return result;
      } catch (error) {
        throw new ChimeraError(
          `Failed to get asset schema for ${gameId}:${assetType}`,
          ErrorCodes.ASSET_SCHEMA_NOT_FOUND,
          error
        );
      }
    },

    /**
     * Get universal traits that work across all games
     */
    getUniversalTraits: async (): Promise<AssetSchema['traits']> => {
      try {
        const query = gql`
          query GetUniversalTraits {
            universalTraits {
              name
              traitType
              possibleValues
              description
              universal
            }
          }
        `;
        
        const result: any = await this.graphqlClient.request(query);
        return result.universalTraits;
      } catch (error) {
        throw new ChimeraError(
          'Failed to fetch universal traits',
          ErrorCodes.NETWORK_ERROR,
          error
        );
      }
    },
  };

  /**
   * Transaction builders for contract interactions
   */
  transactions = {
    /**
     * Create transaction for registering a new game
     */
    createRegisterGameTx: (
      gameRegistration: GameRegistration,
      senderAddress: string
    ): ChimeraTransaction => {
      this.validateGameRegistration(gameRegistration);

      return {
        typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
        value: {
          sender: senderAddress,
          contract: this.config.contracts.chimeraRegistry,
          msg: { register_game: gameRegistration },
          funds: []
        }
      };
    },

    /**
     * Create transaction for registering an asset schema
     */
    createRegisterAssetSchemaTx: (
      assetSchemaRegistration: AssetSchemaRegistration,
      senderAddress: string
    ): ChimeraTransaction => {
      this.validateAssetSchemaRegistration(assetSchemaRegistration);

      return {
        typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
        value: {
          sender: senderAddress,
          contract: this.config.contracts.chimeraRegistry,
          msg: { register_asset_schema: assetSchemaRegistration },
          funds: []
        }
      };
    },

    /**
     * Create transaction for adding a rule
     */
    createAddRuleTx: (
      ruleData: RuleData,
      senderAddress: string
    ): ChimeraTransaction => {
      this.validateRuleData(ruleData);

      return {
        typeUrl: '/cosmwasm.wasm.v1.MsgExecuteContract',
        value: {
          sender: senderAddress,
          contract: this.config.contracts.cScriptEngine,
          msg: { add_rule: ruleData },
          funds: []
        }
      };
    },
  };

  /**
   * Get the current configuration
   */
  getConfig(): ChimeraConfig {
    return { ...this.config };
  }

  /**
   * Update the configuration
   */
  updateConfig(newConfig: Partial<ChimeraConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    if (newConfig.rpcEndpoint) {
      // Reset the client to force reconnection with new endpoint
      this.cosmWasmClient = null;
    }
    
    if (newConfig.graphqlEndpoint) {
      this.graphqlClient = new GraphQLClient(newConfig.graphqlEndpoint);
    }
  }

  /**
   * Validation methods
   */
  private validateStampData(stampData: StampData): void {
    if (!stampData.game_id || typeof stampData.game_id !== 'string') {
      throw new Error('Invalid game_id in stamp data');
    }
    
    if (!stampData.achievement_type || typeof stampData.achievement_type !== 'string') {
      throw new Error('Invalid achievement_type in stamp data');
    }
    
    if (!stampData.value || typeof stampData.value !== 'string') {
      throw new Error('Invalid value in stamp data');
    }
    
    if (typeof stampData.timestamp !== 'number' || stampData.timestamp <= 0) {
      throw new Error('Invalid timestamp in stamp data');
    }
    
    // Check if timestamp is not in the future
    const now = Math.floor(Date.now() / 1000);
    if (stampData.timestamp > now) {
      throw new Error('Timestamp cannot be in the future');
    }
    
    // Check if timestamp is not too old (1 year)
    const oneYearAgo = now - (365 * 24 * 60 * 60);
    if (stampData.timestamp < oneYearAgo) {
      throw new Error('Timestamp cannot be older than 1 year');
    }
  }

  private validateGameRegistration(gameRegistration: GameRegistration): void {
    if (!gameRegistration.game_id || typeof gameRegistration.game_id !== 'string') {
      throw new Error('Invalid game_id in game registration');
    }
    
    if (!gameRegistration.contract_address || typeof gameRegistration.contract_address !== 'string') {
      throw new Error('Invalid contract_address in game registration');
    }
    
    if (!gameRegistration.metadata || typeof gameRegistration.metadata !== 'object') {
      throw new Error('Invalid metadata in game registration');
    }
    
    if (!gameRegistration.metadata.name || typeof gameRegistration.metadata.name !== 'string') {
      throw new Error('Invalid metadata.name in game registration');
    }
  }

  private validateAssetSchemaRegistration(assetSchemaRegistration: AssetSchemaRegistration): void {
    if (!assetSchemaRegistration.game_id || typeof assetSchemaRegistration.game_id !== 'string') {
      throw new Error('Invalid game_id in asset schema registration');
    }
    
    if (!assetSchemaRegistration.asset_type || typeof assetSchemaRegistration.asset_type !== 'string') {
      throw new Error('Invalid asset_type in asset schema registration');
    }
    
    if (!assetSchemaRegistration.schema || typeof assetSchemaRegistration.schema !== 'object') {
      throw new Error('Invalid schema in asset schema registration');
    }
  }

  private validateRuleData(ruleData: RuleData): void {
    if (!ruleData.rule_id || typeof ruleData.rule_id !== 'string') {
      throw new Error('Invalid rule_id in rule data');
    }
    
    if (!ruleData.game_id || typeof ruleData.game_id !== 'string') {
      throw new Error('Invalid game_id in rule data');
    }
    
    if (!ruleData.name || typeof ruleData.name !== 'string') {
      throw new Error('Invalid name in rule data');
    }
    
    if (!Array.isArray(ruleData.conditions)) {
      throw new Error('Invalid conditions in rule data');
    }
  }

  /**
   * SDK Utilities for asset schema validation and trait mapping
   */
  utils = {
    /**
     * Validate an asset schema structure
     */
    validateAssetSchema: (schema: AssetSchema): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];

      // Basic required fields
      if (!schema.gameId || typeof schema.gameId !== 'string') {
        errors.push('Missing or invalid gameId');
      }

      if (!schema.assetType || typeof schema.assetType !== 'string') {
        errors.push('Missing or invalid assetType');
      }

      if (!Array.isArray(schema.traits)) {
        errors.push('Missing or invalid traits array');
      } else {
        // Validate each trait
        schema.traits.forEach((trait, index) => {
          if (!trait.name || typeof trait.name !== 'string') {
            errors.push(`Trait ${index}: Missing or invalid name`);
          }

          if (!trait.traitType || typeof trait.traitType !== 'string') {
            errors.push(`Trait ${index}: Missing or invalid traitType`);
          }

          if (typeof trait.universal !== 'boolean') {
            errors.push(`Trait ${index}: Missing or invalid universal flag`);
          }

          // Validate enum traits have possible values
          if (trait.traitType === 'enum' && (!trait.possibleValues || !Array.isArray(trait.possibleValues))) {
            errors.push(`Trait ${index}: Enum traits must have possibleValues array`);
          }
        });
      }

      if (!Array.isArray(schema.rarityLevels)) {
        errors.push('Missing or invalid rarityLevels array');
      }

      if (!Array.isArray(schema.categories)) {
        errors.push('Missing or invalid categories array');
      }

      if (typeof schema.version !== 'number' || schema.version < 1) {
        errors.push('Missing or invalid version (must be >= 1)');
      }

      return {
        valid: errors.length === 0,
        errors
      };
    },

    /**
     * Map traits between different asset schemas for interoperability
     */
    mapTraitsBetweenSchemas: (
      sourceAsset: { [key: string]: any },
      sourceSchema: AssetSchema,
      targetSchema: AssetSchema
    ): { mappedAsset: { [key: string]: any }; unmappedTraits: string[] } => {
      const mappedAsset: { [key: string]: any } = {};
      const unmappedTraits: string[] = [];

      // Get universal traits from both schemas
      const sourceUniversalTraits = sourceSchema.traits.filter(t => t.universal);
      const targetUniversalTraits = targetSchema.traits.filter(t => t.universal);

      // Create mapping of universal trait names
      const universalTraitMap = new Map<string, string>();
      targetUniversalTraits.forEach(targetTrait => {
        const matchingSourceTrait = sourceUniversalTraits.find(sourceTrait => 
          sourceTrait.name === targetTrait.name || 
          this.utils.getTraitAliases(sourceTrait.name).includes(targetTrait.name) ||
          this.utils.getTraitAliases(targetTrait.name).includes(sourceTrait.name)
        );
        if (matchingSourceTrait) {
          universalTraitMap.set(matchingSourceTrait.name, targetTrait.name);
        }
      });

      // Map the traits
      Object.entries(sourceAsset).forEach(([key, value]) => {
        if (universalTraitMap.has(key)) {
          const targetKey = universalTraitMap.get(key)!;
          const targetTrait = targetUniversalTraits.find(t => t.name === targetKey);
          
          if (targetTrait) {
            // Type conversion if needed
            mappedAsset[targetKey] = this.utils.convertTraitValue(value, targetTrait.traitType);
          }
        } else {
          unmappedTraits.push(key);
        }
      });

      return {
        mappedAsset,
        unmappedTraits
      };
    },

    /**
     * Get common aliases for trait names to improve mapping
     */
    getTraitAliases: (traitName: string): string[] => {
      const aliasMap: { [key: string]: string[] } = {
        'damage': ['dmg', 'attack', 'power', 'strength'],
        'defense': ['def', 'armor', 'protection', 'shield'],
        'speed': ['velocity', 'agility', 'swiftness'],
        'health': ['hp', 'hitpoints', 'life', 'vitality'],
        'mana': ['mp', 'magic', 'energy', 'spirit'],
        'rarity': ['tier', 'grade', 'quality', 'level'],
        'element': ['elemental_type', 'elemental_affinity', 'damage_type'],
        'weapon_type': ['type', 'category', 'class'],
        'durability': ['condition', 'wear', 'integrity'],
        'value': ['price', 'cost', 'worth', 'gold'],
      };

      return aliasMap[traitName.toLowerCase()] || [];
    },

    /**
     * Convert trait values between different types
     */
    convertTraitValue: (value: any, targetType: string): any => {
      switch (targetType) {
        case 'number':
          const num = Number(value);
          return isNaN(num) ? 0 : num;
        
        case 'string':
          return String(value);
        
        case 'boolean':
          if (typeof value === 'boolean') return value;
          if (typeof value === 'string') {
            return value.toLowerCase() === 'true' || value === '1';
          }
          return Boolean(value);
        
        case 'enum':
          return String(value);
        
        case 'array':
          return Array.isArray(value) ? value : [value];
        
        default:
          return value;
      }
    },

    /**
     * Find compatible traits between two schemas
     */
    findCompatibleTraits: (
      schema1: AssetSchema,
      schema2: AssetSchema
    ): { compatible: Array<{ trait1: string; trait2: string; reason: string }>; total: number } => {
      const compatible: Array<{ trait1: string; trait2: string; reason: string }> = [];
      
      schema1.traits.forEach(trait1 => {
        schema2.traits.forEach(trait2 => {
          // Direct name match
          if (trait1.name === trait2.name) {
            compatible.push({
              trait1: trait1.name,
              trait2: trait2.name,
              reason: 'Exact name match'
            });
          }
          // Alias match
          else if (this.utils.getTraitAliases(trait1.name).includes(trait2.name) ||
                   this.utils.getTraitAliases(trait2.name).includes(trait1.name)) {
            compatible.push({
              trait1: trait1.name,
              trait2: trait2.name,
              reason: 'Alias match'
            });
          }
          // Both universal with compatible types
          else if (trait1.universal && trait2.universal && 
                   this.utils.areTypesCompatible(trait1.traitType, trait2.traitType)) {
            compatible.push({
              trait1: trait1.name,
              trait2: trait2.name,
              reason: 'Universal traits with compatible types'
            });
          }
        });
      });

      return {
        compatible,
        total: schema1.traits.length + schema2.traits.length
      };
    },

    /**
     * Check if two trait types are compatible for conversion
     */
    areTypesCompatible: (type1: string, type2: string): boolean => {
      const compatibilityMatrix: { [key: string]: string[] } = {
        'string': ['enum', 'boolean'],
        'number': ['string', 'boolean'],
        'boolean': ['string', 'number'],
        'enum': ['string'],
        'array': ['string']
      };

      return type1 === type2 || 
             (compatibilityMatrix[type1]?.includes(type2)) || 
             (compatibilityMatrix[type2]?.includes(type1));
    },

    /**
     * Generate a compatibility report between two games' asset schemas
     */
    generateCompatibilityReport: async (
      game1Id: string,
      game2Id: string,
      assetType: string
    ): Promise<{
      compatible: boolean;
      compatibility_score: number;
      details: {
        total_traits_game1: number;
        total_traits_game2: number;
        compatible_traits: number;
        incompatible_traits: number;
        suggestions: string[];
      };
    }> => {
      try {
        // Get schemas for both games
        const [schema1, schema2] = await Promise.all([
          this.assetSchemas.getSchema(game1Id, assetType),
          this.assetSchemas.getSchema(game2Id, assetType)
        ]);

        const compatibilityAnalysis = this.utils.findCompatibleTraits(schema1, schema2);
        const totalTraitsGame1 = schema1.traits.length;
        const totalTraitsGame2 = schema2.traits.length;
        const compatibleTraits = compatibilityAnalysis.compatible.length;
        const maxPossibleTraits = Math.max(totalTraitsGame1, totalTraitsGame2);
        const compatibilityScore = maxPossibleTraits > 0 ? compatibleTraits / maxPossibleTraits : 0;

        // Generate suggestions
        const suggestions: string[] = [];
        
        if (compatibilityScore < 0.5) {
          suggestions.push('Consider adding more universal traits to improve interoperability');
        }
        
        if (schema1.traits.filter(t => t.universal).length < schema1.traits.length * 0.3) {
          suggestions.push(`${game1Id}: Consider marking more traits as universal`);
        }
        
        if (schema2.traits.filter(t => t.universal).length < schema2.traits.length * 0.3) {
          suggestions.push(`${game2Id}: Consider marking more traits as universal`);
        }

        const incompatibleGame1 = schema1.traits.filter(t1 => 
          !compatibilityAnalysis.compatible.some(c => c.trait1 === t1.name)
        );
        
        const incompatibleGame2 = schema2.traits.filter(t2 => 
          !compatibilityAnalysis.compatible.some(c => c.trait2 === t2.name)
        );

        if (incompatibleGame1.length > 0) {
          suggestions.push(`${game1Id}: Consider creating mappings for: ${incompatibleGame1.map(t => t.name).join(', ')}`);
        }
        
        if (incompatibleGame2.length > 0) {
          suggestions.push(`${game2Id}: Consider creating mappings for: ${incompatibleGame2.map(t => t.name).join(', ')}`);
        }

        return {
          compatible: compatibilityScore >= 0.5,
          compatibility_score: Math.round(compatibilityScore * 100) / 100,
          details: {
            total_traits_game1: totalTraitsGame1,
            total_traits_game2: totalTraitsGame2,
            compatible_traits: compatibleTraits,
            incompatible_traits: (totalTraitsGame1 + totalTraitsGame2) - (compatibleTraits * 2),
            suggestions
          }
        };
      } catch (error) {
        throw new ChimeraError(
          `Failed to generate compatibility report for ${game1Id} and ${game2Id}`,
          ErrorCodes.CONTRACT_ERROR,
          error
        );
      }
    }
  };
}