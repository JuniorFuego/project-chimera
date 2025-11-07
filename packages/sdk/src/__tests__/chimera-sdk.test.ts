import { ChimeraSDK, ChimeraTransaction } from '../chimera-sdk';
import { ChimeraConfig, StampData, GameRegistration, AssetSchemaRegistration, RuleData, TraitType } from '@chimera/shared-types';
import { CosmWasmClient } from '@cosmjs/cosmwasm-stargate';
import { GraphQLClient } from 'graphql-request';

// Mock the external dependencies
jest.mock('@cosmjs/cosmwasm-stargate');
jest.mock('graphql-request');

const mockCosmWasmClient = {
  connect: jest.fn(),
  queryContractSmart: jest.fn(),
};

const mockGraphQLClient = GraphQLClient as jest.MockedClass<typeof GraphQLClient>;

// Mock CosmWasmClient.connect to return our mock
(CosmWasmClient.connect as jest.Mock) = jest.fn().mockResolvedValue(mockCosmWasmClient);

describe('ChimeraSDK', () => {
  const mockConfig: ChimeraConfig = {
    rpcEndpoint: 'http://localhost:26657',
    graphqlEndpoint: 'http://localhost:3001/graphql',
    contracts: {
      chimeraId: 'chimera_id_contract',
      chimeraRegistry: 'chimera_registry_contract',
      cScriptEngine: 'c_script_engine_contract',
    },
  };

  let sdk: ChimeraSDK;
  let mockGraphQLClientInstance: jest.Mocked<GraphQLClient>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockGraphQLClientInstance = {
      request: jest.fn(),
    } as any;
    
    mockGraphQLClient.mockImplementation(() => mockGraphQLClientInstance);
    
    sdk = new ChimeraSDK(mockConfig);
  });

  describe('Configuration', () => {
    it('should initialize with config', () => {
      expect(sdk.getConfig()).toEqual(mockConfig);
    });

    it('should update configuration', () => {
      const newConfig = {
        rpcEndpoint: 'http://new-endpoint:26657',
        graphqlEndpoint: 'http://new-graphql:3001/graphql',
      };
      
      sdk.updateConfig(newConfig);
      
      const updatedConfig = sdk.getConfig();
      expect(updatedConfig.rpcEndpoint).toBe(newConfig.rpcEndpoint);
      expect(updatedConfig.graphqlEndpoint).toBe(newConfig.graphqlEndpoint);
      expect(updatedConfig.contracts).toEqual(mockConfig.contracts);
    });
  });

  describe('Passport Operations', () => {
    describe('getData', () => {
      it('should fetch player data from GraphQL indexer', async () => {
        const mockPlayerData = {
          player: {
            id: 'cosmos1abc123',
            passportId: 'CHIMERA_1',
            stamps: [],
            stats: {
              totalAchievements: 5,
              gamesPlayed: 2,
              rarityBreakdown: {
                common: 3,
                rare: 2,
                epic: 0,
                legendary: 0,
              },
              categoryBreakdown: {},
              firstAchievement: new Date(),
              lastActivity: new Date(),
            },
            gameHistory: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        };
        
        mockGraphQLClientInstance.request.mockResolvedValue(mockPlayerData);
        
        const result = await sdk.passport.getData('cosmos1abc123');
        
        expect(mockGraphQLClientInstance.request).toHaveBeenCalledTimes(1);
        expect(result).toEqual(mockPlayerData.player);
      });

      it('should throw error when player not found', async () => {
        mockGraphQLClientInstance.request.mockResolvedValue({ player: null });
        
        await expect(sdk.passport.getData('cosmos1notfound'))
          .rejects.toThrow('Player not found: cosmos1notfound');
      });
    });

    describe('getOnChainData', () => {
      it('should fetch passport data from smart contract', async () => {
        const mockOnChainData = {
          passport_id: 'CHIMERA_1',
          stamps: [],
          created_at: 1640995200,
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockOnChainData);
        
        const result = await sdk.passport.getOnChainData('cosmos1abc123');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'chimera_id_contract',
          { get_passport: { player: 'cosmos1abc123' } }
        );
        expect(result).toEqual(mockOnChainData);
      });
    });

    describe('getStamps', () => {
      it('should fetch stamps for a player', async () => {
        const mockStamps = {
          stamps: [
            {
              game_id: 'game1',
              achievement_type: 'level_reached',
              value: '10',
              timestamp: 1640995200,
            },
          ],
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockStamps);
        
        const result = await sdk.passport.getStamps('cosmos1abc123', 'game1');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'chimera_id_contract',
          { 
            get_stamps: { 
              player: 'cosmos1abc123',
              game_id: 'game1'
            } 
          }
        );
        expect(result).toEqual(mockStamps.stamps);
      });
    });
  });

  describe('Transaction Builders', () => {
    describe('createAddStampTx', () => {
      it('should create valid add stamp transaction', () => {
        const validStampData: StampData = {
          game_id: 'game1',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: Math.floor(Date.now() / 1000) - 1000, // 1000 seconds ago
        };
        
        const tx = sdk.createAddStampTx('cosmos1player', validStampData, 'cosmos1game');
        
        expect(tx.value.sender).toBe('cosmos1game');
        expect(tx.value.contract).toBe('chimera_id_contract');
        expect(tx.value.msg).toEqual({
          add_stamp: {
            player: 'cosmos1player',
            stamp_data: validStampData,
          },
        });
      });

      it('should throw error for invalid stamp data', () => {
        const invalidStampData = {
          game_id: '',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: Math.floor(Date.now() / 1000),
        } as StampData;
        
        expect(() => {
          sdk.createAddStampTx('cosmos1player', invalidStampData, 'cosmos1game');
        }).toThrow('Invalid game_id in stamp data');
      });

      it('should throw error for future timestamp', () => {
        const futureStampData: StampData = {
          game_id: 'game1',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: Math.floor(Date.now() / 1000) + 1000, // 1000 seconds in future
        };
        
        expect(() => {
          sdk.createAddStampTx('cosmos1player', futureStampData, 'cosmos1game');
        }).toThrow('Timestamp cannot be in the future');
      });
    });
  });

  describe('Rules Operations', () => {
    describe('evaluate', () => {
      it('should evaluate rule and return boolean result', async () => {
        mockCosmWasmClient.queryContractSmart.mockResolvedValue({
          result: true,
        });
        
        const result = await sdk.rules.evaluate('rule1', 'cosmos1player');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'c_script_engine_contract',
          {
            evaluate_rule: {
              rule_id: 'rule1',
              player: 'cosmos1player',
            },
          }
        );
        expect(result).toBe(true);
      });
    });

    describe('evaluateDetailed', () => {
      it('should evaluate rule and return detailed result', async () => {
        const mockDetailedResult = {
          result: true,
          details: 'Player meets all requirements',
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockDetailedResult);
        
        const result = await sdk.rules.evaluateDetailed('rule1', 'cosmos1player');
        
        expect(result).toEqual(mockDetailedResult);
      });
    });

    describe('getRule', () => {
      it('should fetch rule data', async () => {
        const mockRule = {
          id: 'rule1',
          gameId: 'game1',
          name: 'Level 10 Achievement',
          description: 'Unlock after reaching level 10',
          conditions: [],
          active: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockRule);
        
        const result = await sdk.rules.getRule('rule1');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'c_script_engine_contract',
          { get_rule: { rule_id: 'rule1' } }
        );
        expect(result).toEqual(mockRule);
      });
    });

    describe('listGameRules', () => {
      it('should list all rules for a game', async () => {
        const mockRules = {
          rules: [
            { id: 'rule1', gameId: 'game1' },
            { id: 'rule2', gameId: 'game1' },
          ],
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockRules);
        
        const result = await sdk.rules.listGameRules('game1');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'c_script_engine_contract',
          { list_game_rules: { game_id: 'game1' } }
        );
        expect(result).toEqual(mockRules.rules);
      });
    });
  });

  describe('Games Operations', () => {
    describe('getData', () => {
      it('should fetch game data from GraphQL indexer', async () => {
        const mockGameData = {
          gameByGameId: {
            id: '1',
            gameId: 'game1',
            name: 'Test Game',
            contractAddress: 'cosmos1game',
            metadata: {
              name: 'Test Game',
              description: 'A test game',
              category: 'RPG',
              tags: ['fantasy', 'adventure'],
              version: '1.0.0',
            },
            active: true,
            totalPlayers: 100,
            createdAt: new Date(),
            assetSchemas: [],
          },
        };
        
        mockGraphQLClientInstance.request.mockResolvedValue(mockGameData);
        
        const result = await sdk.games.getData('game1');
        
        expect(mockGraphQLClientInstance.request).toHaveBeenCalledTimes(1);
        expect(result).toEqual(mockGameData.gameByGameId);
      });
    });

    describe('isWhitelisted', () => {
      it('should check if game is whitelisted', async () => {
        mockCosmWasmClient.queryContractSmart.mockResolvedValue({
          whitelisted: true,
        });
        
        const result = await sdk.games.isWhitelisted('cosmos1game');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'chimera_registry_contract',
          { is_game_whitelisted: { contract_address: 'cosmos1game' } }
        );
        expect(result).toBe(true);
      });
    });

    describe('listGames', () => {
      it('should list registered games', async () => {
        const mockGames = {
          games: [
            { id: '1', gameId: 'game1', name: 'Game 1' },
            { id: '2', gameId: 'game2', name: 'Game 2' },
          ],
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockGames);
        
        const result = await sdk.games.listGames(10, 'game1');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'chimera_registry_contract',
          {
            list_games: {
              limit: 10,
              start_after: 'game1',
            },
          }
        );
        expect(result).toEqual(mockGames.games);
      });
    });
  });

  describe('Asset Schema Operations', () => {
    describe('getSchema', () => {
      it('should fetch asset schema', async () => {
        const mockSchema = {
          gameId: 'game1',
          assetType: 'weapon',
          traits: [],
          rarityLevels: ['common', 'rare'],
          categories: ['sword', 'axe'],
          version: 1,
        };
        
        mockCosmWasmClient.queryContractSmart.mockResolvedValue(mockSchema);
        
        const result = await sdk.assetSchemas.getSchema('game1', 'weapon');
        
        expect(mockCosmWasmClient.queryContractSmart).toHaveBeenCalledWith(
          'chimera_registry_contract',
          {
            get_asset_schema: {
              game_id: 'game1',
              asset_type: 'weapon',
            },
          }
        );
        expect(result).toEqual(mockSchema);
      });
    });

    describe('getUniversalTraits', () => {
      it('should fetch universal traits', async () => {
        const mockTraits = {
          universalTraits: [
            {
              name: 'damage',
              traitType: TraitType.Number,
              description: 'Damage value',
              universal: true,
            },
          ],
        };
        
        mockGraphQLClientInstance.request.mockResolvedValue(mockTraits);
        
        const result = await sdk.assetSchemas.getUniversalTraits();
        
        expect(mockGraphQLClientInstance.request).toHaveBeenCalledTimes(1);
        expect(result).toEqual(mockTraits.universalTraits);
      });
    });
  });

  describe('Transaction Builders', () => {
    describe('createRegisterGameTx', () => {
      it('should create valid register game transaction', () => {
        const gameRegistration: GameRegistration = {
          game_id: 'game1',
          contract_address: 'cosmos1game',
          metadata: {
            name: 'Test Game',
            description: 'A test game',
            category: 'RPG',
            tags: ['fantasy'],
            version: '1.0.0',
          },
        };
        
        const tx = sdk.transactions.createRegisterGameTx(gameRegistration, 'cosmos1admin');
        
        expect(tx.value.sender).toBe('cosmos1admin');
        expect(tx.value.contract).toBe('chimera_registry_contract');
        expect(tx.value.msg).toEqual({
          register_game: gameRegistration,
        });
      });
    });

    describe('createRegisterAssetSchemaTx', () => {
      it('should create valid register asset schema transaction', () => {
        const assetSchemaRegistration: AssetSchemaRegistration = {
          game_id: 'game1',
          asset_type: 'weapon',
          schema: {
            gameId: 'game1',
            assetType: 'weapon',
            traits: [],
            rarityLevels: ['common'],
            categories: ['sword'],
            version: 1,
          },
        };
        
        const tx = sdk.transactions.createRegisterAssetSchemaTx(assetSchemaRegistration, 'cosmos1game');
        
        expect(tx.value.sender).toBe('cosmos1game');
        expect(tx.value.contract).toBe('chimera_registry_contract');
        expect(tx.value.msg).toEqual({
          register_asset_schema: assetSchemaRegistration,
        });
      });
    });

    describe('createAddRuleTx', () => {
      it('should create valid add rule transaction', () => {
        const ruleData: RuleData = {
          rule_id: 'rule1',
          game_id: 'game1',
          name: 'Level 10 Rule',
          description: 'Unlock at level 10',
          conditions: [],
        };
        
        const tx = sdk.transactions.createAddRuleTx(ruleData, 'cosmos1game');
        
        expect(tx.value.sender).toBe('cosmos1game');
        expect(tx.value.contract).toBe('c_script_engine_contract');
        expect(tx.value.msg).toEqual({
          add_rule: ruleData,
        });
      });
    });
  });

  describe('Validation', () => {
    describe('validateStampData', () => {
      it('should pass validation for valid stamp data', () => {
        const validStampData: StampData = {
          game_id: 'game1',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: Math.floor(Date.now() / 1000) - 1000,
        };
        
        expect(() => {
          sdk.createAddStampTx('cosmos1player', validStampData, 'cosmos1game');
        }).not.toThrow();
      });

      it('should fail validation for missing fields', () => {
        const invalidStampData = {
          game_id: '',
          achievement_type: '',
          value: '',
          timestamp: 0,
        } as StampData;
        
        expect(() => {
          sdk.createAddStampTx('cosmos1player', invalidStampData, 'cosmos1game');
        }).toThrow();
      });

      it('should fail validation for old timestamp', () => {
        const oldStampData: StampData = {
          game_id: 'game1',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: Math.floor(Date.now() / 1000) - (366 * 24 * 60 * 60), // Over 1 year ago
        };
        
        expect(() => {
          sdk.createAddStampTx('cosmos1player', oldStampData, 'cosmos1game');
        }).toThrow('Timestamp cannot be older than 1 year');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle GraphQL errors gracefully', async () => {
      mockGraphQLClientInstance.request.mockRejectedValue(new Error('Network error'));
      
      await expect(sdk.passport.getData('cosmos1test'))
        .rejects.toThrow('Failed to fetch player data from indexer');
    });

    it('should handle contract query errors gracefully', async () => {
      mockCosmWasmClient.queryContractSmart.mockRejectedValue(new Error('Contract error'));
      
      await expect(sdk.passport.getOnChainData('cosmos1test'))
        .rejects.toThrow('Failed to fetch on-chain passport data');
    });
  });
});