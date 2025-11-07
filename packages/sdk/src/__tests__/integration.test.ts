import { ChimeraSDK } from '../chimera-sdk';
import { 
  ChimeraConfig, 
  StampData, 
  GameRegistration, 
  TraitType,
  ConditionType,
  Operator,
  LogicalOperator
} from '@chimera/shared-types';

/**
 * Integration tests for ChimeraSDK
 * These tests demonstrate real-world usage scenarios
 */
describe('ChimeraSDK Integration Tests', () => {
  let sdk: ChimeraSDK;
  
  const testConfig: ChimeraConfig = {
    rpcEndpoint: 'https://saga-testnet-rpc.polkachu.com',
    graphqlEndpoint: 'http://localhost:3001/graphql',
    contracts: {
      chimeraId: 'saga1test123...',
      chimeraRegistry: 'saga1registry456...',
      cScriptEngine: 'saga1engine789...',
    },
  };

  beforeEach(() => {
    sdk = new ChimeraSDK(testConfig);
  });

  describe('SDK Configuration and Setup', () => {
    it('should create SDK with proper configuration', () => {
      expect(sdk.getConfig()).toEqual(testConfig);
    });

    it('should allow configuration updates', () => {
      const newEndpoint = 'https://saga-mainnet-rpc.polkachu.com';
      sdk.updateConfig({ rpcEndpoint: newEndpoint });
      
      expect(sdk.getConfig().rpcEndpoint).toBe(newEndpoint);
      expect(sdk.getConfig().contracts).toEqual(testConfig.contracts);
    });
  });

  describe('Player Passport Workflow', () => {
    it('should create proper stamp transaction for achievement', () => {
      const playerAddress = 'saga1player123...';
      const gameAddress = 'saga1game456...';
      
      const achievementStamp: StampData = {
        game_id: 'dragon_quest_saga',
        achievement_type: 'boss_defeated',
        value: 'ancient_dragon',
        metadata: JSON.stringify({
          boss_level: 75,
          damage_dealt: 50000,
          time_taken: 180,
          party_size: 4
        }),
        timestamp: Math.floor(Date.now() / 1000) - 300, // 5 minutes ago
      };

      const tx = sdk.createAddStampTx(playerAddress, achievementStamp, gameAddress);

      expect(tx.typeUrl).toBe('/cosmwasm.wasm.v1.MsgExecuteContract');
      expect(tx.value.sender).toBe(gameAddress);
      expect(tx.value.contract).toBe(testConfig.contracts.chimeraId);
      expect(tx.value.msg.add_stamp.player).toBe(playerAddress);
      expect(tx.value.msg.add_stamp.stamp_data).toEqual(achievementStamp);
    });

    it('should validate achievement timestamps properly', () => {
      const futureStamp: StampData = {
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '100',
        timestamp: Math.floor(Date.now() / 1000) + 3600, // 1 hour in future
      };

      expect(() => {
        sdk.createAddStampTx('saga1player', futureStamp, 'saga1game');
      }).toThrow('Timestamp cannot be in the future');
    });

    it('should reject very old achievements', () => {
      const ancientStamp: StampData = {
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '1',
        timestamp: Math.floor(Date.now() / 1000) - (400 * 24 * 60 * 60), // Over 1 year ago
      };

      expect(() => {
        sdk.createAddStampTx('saga1player', ancientStamp, 'saga1game');
      }).toThrow('Timestamp cannot be older than 1 year');
    });
  });

  describe('Game Registration Workflow', () => {
    it('should create proper game registration transaction', () => {
      const gameRegistration: GameRegistration = {
        game_id: 'crypto_legends_rpg',
        contract_address: 'saga1cryptolegends789...',
        metadata: {
          name: 'Crypto Legends RPG',
          description: 'A blockchain-based fantasy RPG with cross-game character progression',
          website: 'https://cryptolegends.game',
          logo: 'https://cryptolegends.game/logo.png',
          category: 'RPG',
          tags: ['fantasy', 'multiplayer', 'cross-chain', 'character-progression'],
          version: '1.2.0',
        },
      };

      const adminAddress = 'saga1admin123...';
      const tx = sdk.transactions.createRegisterGameTx(gameRegistration, adminAddress);

      expect(tx.typeUrl).toBe('/cosmwasm.wasm.v1.MsgExecuteContract');
      expect(tx.value.sender).toBe(adminAddress);
      expect(tx.value.contract).toBe(testConfig.contracts.chimeraRegistry);
      expect(tx.value.msg.register_game).toEqual(gameRegistration);
    });

    it('should validate game registration data', () => {
      const invalidGameRegistration = {
        game_id: '', // Invalid: empty game_id
        contract_address: 'saga1contract...',
        metadata: {
          name: 'Test Game',
          description: 'A test game',
          category: 'Test',
          tags: [],
          version: '1.0.0',
        },
      } as GameRegistration;

      expect(() => {
        sdk.transactions.createRegisterGameTx(invalidGameRegistration, 'saga1admin');
      }).toThrow('Invalid game_id in game registration');
    });
  });

  describe('Asset Schema Registration Workflow', () => {
    it('should create weapon schema registration transaction', () => {
      const weaponSchema = {
        game_id: 'crypto_legends_rpg',
        asset_type: 'weapon',
        schema: {
          gameId: 'crypto_legends_rpg',
          assetType: 'weapon',
          traits: [
            {
              name: 'damage',
              traitType: TraitType.Number,
              description: 'Base damage value',
              universal: true,
            },
            {
              name: 'weapon_type',
              traitType: TraitType.Enum,
              possibleValues: ['sword', 'axe', 'bow', 'staff', 'dagger'],
              description: 'Type of weapon',
              universal: true,
            },
            {
              name: 'elemental_affinity',
              traitType: TraitType.Enum,
              possibleValues: ['fire', 'water', 'earth', 'air', 'light', 'dark', 'neutral'],
              description: 'Elemental damage type',
              universal: true,
            },
            {
              name: 'enchantment_level',
              traitType: TraitType.Number,
              description: 'Level of magical enhancement',
              universal: false, // Game-specific trait
            },
          ],
          rarityLevels: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'],
          categories: ['melee', 'ranged', 'magic'],
          version: 1,
        },
      };

      const gameAddress = 'saga1cryptolegends789...';
      const tx = sdk.transactions.createRegisterAssetSchemaTx(weaponSchema, gameAddress);

      expect(tx.typeUrl).toBe('/cosmwasm.wasm.v1.MsgExecuteContract');
      expect(tx.value.sender).toBe(gameAddress);
      expect(tx.value.contract).toBe(testConfig.contracts.chimeraRegistry);
      expect(tx.value.msg.register_asset_schema).toEqual(weaponSchema);
    });
  });

  describe('Cross-Game Rule Creation Workflow', () => {
    it('should create cross-game unlock rule transaction', () => {
      const unlockRule = {
        rule_id: 'legendary_weapon_unlock',
        game_id: 'crypto_legends_rpg',
        name: 'Legendary Weapon Access',
        description: 'Unlock legendary weapons for players who have defeated end-game bosses in any registered game',
        conditions: [
          {
            conditionType: ConditionType.Achievement,
            target: 'boss_defeated',
            operator: Operator.HasAny,
            value: 'end_game_boss',
            logicalOperator: LogicalOperator.Or,
          },
          {
            conditionType: ConditionType.StampCount,
            target: 'boss_defeated',
            operator: Operator.GreaterThan,
            value: '10',
          },
        ],
      };

      const gameAddress = 'saga1cryptolegends789...';
      const tx = sdk.transactions.createAddRuleTx(unlockRule, gameAddress);

      expect(tx.typeUrl).toBe('/cosmwasm.wasm.v1.MsgExecuteContract');
      expect(tx.value.sender).toBe(gameAddress);
      expect(tx.value.contract).toBe(testConfig.contracts.cScriptEngine);
      expect(tx.value.msg.add_rule).toEqual(unlockRule);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle validation errors gracefully', () => {
      const invalidStamp: StampData = {
        game_id: '',
        achievement_type: '',
        value: '',
        timestamp: -1,
      };

      expect(() => {
        sdk.createAddStampTx('saga1player', invalidStamp, 'saga1game');
      }).toThrow();
    });

    it('should handle network configuration changes', () => {
      const originalConfig = sdk.getConfig();
      
      sdk.updateConfig({
        rpcEndpoint: 'https://new-endpoint.com',
        graphqlEndpoint: 'https://new-graphql.com',
      });

      const updatedConfig = sdk.getConfig();
      expect(updatedConfig.rpcEndpoint).toBe('https://new-endpoint.com');
      expect(updatedConfig.graphqlEndpoint).toBe('https://new-graphql.com');
      expect(updatedConfig.contracts).toEqual(originalConfig.contracts);
    });
  });

  describe('Real-World Gaming Scenarios', () => {
    it('should support RPG character progression across games', () => {
      // Player reaches level 50 in Game A
      const levelAchievement: StampData = {
        game_id: 'fantasy_realm',
        achievement_type: 'level_reached',
        value: '50',
        metadata: JSON.stringify({
          class: 'warrior',
          total_xp: 125000,
          skills_unlocked: ['berserker_rage', 'armor_mastery'],
        }),
        timestamp: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
      };

      const levelTx = sdk.createAddStampTx(
        'saga1player123...',
        levelAchievement,
        'saga1fantasy456...'
      );

      expect(levelTx.value.msg.add_stamp.stamp_data).toEqual(levelAchievement);

      // Player defeats raid boss in Game B
      const bossAchievement: StampData = {
        game_id: 'mmorpg_universe',
        achievement_type: 'raid_boss_defeated',
        value: 'shadow_lord',
        metadata: JSON.stringify({
          raid_size: 20,
          role: 'tank',
          damage_taken: 75000,
          healing_received: 45000,
        }),
        timestamp: Math.floor(Date.now() / 1000) - 1800, // 30 minutes ago
      };

      const bossTx = sdk.createAddStampTx(
        'saga1player123...',
        bossAchievement,
        'saga1mmorpg789...'
      );

      expect(bossTx.value.msg.add_stamp.stamp_data).toEqual(bossAchievement);
    });

    it('should support trading card game achievements', () => {
      const tournamentWin: StampData = {
        game_id: 'cosmic_cards',
        achievement_type: 'tournament_victory',
        value: 'weekly_championship',
        metadata: JSON.stringify({
          deck_archetype: 'control',
          games_played: 7,
          win_rate: 0.86,
          final_rank: 1,
          total_participants: 256,
        }),
        timestamp: Math.floor(Date.now() / 1000) - 7200, // 2 hours ago
      };

      const tx = sdk.createAddStampTx(
        'saga1cardmaster...',
        tournamentWin,
        'saga1cosmiccards...'
      );

      expect(tx.value.msg.add_stamp.stamp_data.achievement_type).toBe('tournament_victory');
      expect(JSON.parse(tx.value.msg.add_stamp.stamp_data.metadata!).final_rank).toBe(1);
    });

    it('should support strategy game achievements', () => {
      const empireBuilding: StampData = {
        game_id: 'galactic_empire',
        achievement_type: 'empire_milestone',
        value: 'thousand_planets',
        metadata: JSON.stringify({
          planets_controlled: 1000,
          total_population: 500000000,
          military_strength: 250000,
          economic_output: 1000000,
          technology_level: 15,
        }),
        timestamp: Math.floor(Date.now() / 1000) - 14400, // 4 hours ago
      };

      const tx = sdk.createAddStampTx(
        'saga1emperor...',
        empireBuilding,
        'saga1galactic...'
      );

      const metadata = JSON.parse(tx.value.msg.add_stamp.stamp_data.metadata!);
      expect(metadata.planets_controlled).toBe(1000);
      expect(metadata.technology_level).toBe(15);
    });
  });
});