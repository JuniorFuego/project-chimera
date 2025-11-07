import { ChimeraSDK } from '../chimera-sdk';
import { 
  ChimeraConfig, 
  StampData, 
  GameRegistration, 
  AssetSchemaRegistration,
  RuleData,
  TraitType,
  ConditionType,
  Operator,
  LogicalOperator
} from '@chimera/shared-types';

/**
 * End-to-end tests simulating complete developer workflows
 */
describe('ChimeraSDK E2E Developer Workflows', () => {
  let sdk: ChimeraSDK;
  
  const testConfig: ChimeraConfig = {
    rpcEndpoint: 'https://saga-testnet-rpc.polkachu.com',
    graphqlEndpoint: 'http://localhost:3001/graphql',
    contracts: {
      chimeraId: 'saga1chimeraid123...',
      chimeraRegistry: 'saga1registry456...',
      cScriptEngine: 'saga1engine789...',
    },
  };

  beforeEach(() => {
    sdk = new ChimeraSDK(testConfig);
  });

  describe('Complete Game Developer Onboarding', () => {
    it('should complete full developer journey: registration → schema → rules', () => {
      const gameId = 'epic_quest_rpg';
      const developerAddress = 'saga1developer123...';
      const adminAddress = 'saga1admin456...';

      // Step 1: Game Registration
      const gameRegistration: GameRegistration = {
        game_id: gameId,
        contract_address: developerAddress,
        metadata: {
          name: 'Epic Quest RPG',
          description: 'A fantasy RPG with character progression',
          website: 'https://epicquest.game',
          category: 'RPG',
          tags: ['fantasy', 'character-progression'],
          version: '2.1.0',
        },
      };

      const gameRegistrationTx = sdk.transactions.createRegisterGameTx(gameRegistration, adminAddress);
      expect(gameRegistrationTx.value.sender).toBe(adminAddress);
      expect(gameRegistrationTx.value.msg.register_game).toEqual(gameRegistration);

      // Step 2: Asset Schema Registration
      const weaponSchema: AssetSchemaRegistration = {
        game_id: gameId,
        asset_type: 'weapon',
        schema: {
          gameId: gameId,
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
              possibleValues: ['sword', 'axe', 'bow'],
              description: 'Type of weapon',
              universal: true,
            },
          ],
          rarityLevels: ['common', 'rare', 'legendary'],
          categories: ['melee', 'ranged'],
          version: 1,
        },
      };

      const schemaTx = sdk.transactions.createRegisterAssetSchemaTx(weaponSchema, developerAddress);
      expect(schemaTx.value.msg.register_asset_schema).toEqual(weaponSchema);

      // Step 3: Rule Creation
      const veteranRule: RuleData = {
        rule_id: 'veteran_benefits',
        game_id: gameId,
        name: 'Veteran Player Benefits',
        description: 'Bonuses for experienced players',
        conditions: [
          {
            conditionType: ConditionType.StampCount,
            target: 'boss_defeated',
            operator: Operator.GreaterThan,
            value: '5',
          },
        ],
      };

      const ruleTx = sdk.transactions.createAddRuleTx(veteranRule, developerAddress);
      expect(ruleTx.value.msg.add_rule).toEqual(veteranRule);

      // Step 4: Validate Schema
      const validation = sdk.utils.validateAssetSchema(weaponSchema.schema);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  describe('Cross-Game Asset Interoperability', () => {
    it('should demonstrate asset mapping between games', () => {
      const game1Schema = {
        gameId: 'medieval_quest',
        assetType: 'weapon',
        traits: [
          { name: 'damage', traitType: TraitType.Number, description: 'Damage', universal: true },
          { name: 'weapon_type', traitType: TraitType.Enum, possibleValues: ['sword'], description: 'Type', universal: true },
        ],
        rarityLevels: ['common'],
        categories: ['melee'],
        version: 1,
      };

      const game2Schema = {
        gameId: 'space_battles',
        assetType: 'weapon',
        traits: [
          { name: 'dmg', traitType: TraitType.Number, description: 'Attack power', universal: true },
          { name: 'type', traitType: TraitType.String, description: 'Category', universal: true },
        ],
        rarityLevels: ['standard'],
        categories: ['energy'],
        version: 1,
      };

      const medievalSword = { damage: 150, weapon_type: 'sword' };

      const mappingResult = sdk.utils.mapTraitsBetweenSchemas(
        medievalSword,
        game1Schema,
        game2Schema
      );

      // Should map 'damage' to 'dmg' via aliases
      expect(mappingResult.mappedAsset.dmg).toBe(150);
      expect(mappingResult.unmappedTraits.length).toBeGreaterThanOrEqual(0);

      const compatibility = sdk.utils.findCompatibleTraits(game1Schema, game2Schema);
      expect(compatibility.compatible.length).toBeGreaterThan(0);
    });
  });

  describe('Player Achievement Journey', () => {
    it('should track player progression across games', () => {
      const playerId = 'saga1player123...';
      const currentTime = Math.floor(Date.now() / 1000);

      const rpgAchievement: StampData = {
        game_id: 'epic_quest_rpg',
        achievement_type: 'level_reached',
        value: '50',
        metadata: JSON.stringify({
          class: 'warrior',
          total_xp: 125000,
        }),
        timestamp: currentTime - 3600,
      };

      const cardTournament: StampData = {
        game_id: 'cosmic_cards',
        achievement_type: 'tournament_win',
        value: 'weekly_championship',
        metadata: JSON.stringify({
          participants: 128,
          final_rank: 1,
        }),
        timestamp: currentTime - 1800,
      };

      const rpgTx = sdk.createAddStampTx(playerId, rpgAchievement, 'saga1rpg...');
      const cardTx = sdk.createAddStampTx(playerId, cardTournament, 'saga1cards...');

      expect(rpgTx.value.msg.add_stamp.stamp_data).toEqual(rpgAchievement);
      expect(cardTx.value.msg.add_stamp.stamp_data).toEqual(cardTournament);

      // Validate metadata
      const rpgMeta = JSON.parse(rpgAchievement.metadata!);
      expect(rpgMeta.class).toBe('warrior');
      expect(rpgMeta.total_xp).toBe(125000);
    });
  });

  describe('Advanced Utilities and Validation', () => {
    it('should handle complex schema validation and trait mapping', () => {
      const complexSchema = {
        gameId: 'advanced_game',
        assetType: 'armor',
        traits: [
          { name: 'defense', traitType: TraitType.Number, description: 'Defense rating', universal: true },
          { name: 'armor_type', traitType: TraitType.Enum, possibleValues: ['light', 'heavy'], description: 'Type', universal: true },
          { name: 'special_ability', traitType: TraitType.String, description: 'Special power', universal: false },
        ],
        rarityLevels: ['common', 'rare', 'legendary'],
        categories: ['defensive'],
        version: 1,
      };

      // Test schema validation
      const validation = sdk.utils.validateAssetSchema(complexSchema);
      expect(validation.valid).toBe(true);

      // Test trait aliases
      const defenseAliases = sdk.utils.getTraitAliases('defense');
      expect(defenseAliases).toContain('armor');
      expect(defenseAliases).toContain('protection');

      // Test type compatibility
      expect(sdk.utils.areTypesCompatible('number', 'string')).toBe(true);
      expect(sdk.utils.areTypesCompatible('enum', 'string')).toBe(true);

      // Test value conversion
      expect(sdk.utils.convertTraitValue('123', 'number')).toBe(123);
      expect(sdk.utils.convertTraitValue(true, 'string')).toBe('true');
      expect(sdk.utils.convertTraitValue('heavy', 'enum')).toBe('heavy');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle validation errors gracefully', () => {
      // Invalid schema
      const invalidSchema = {
        gameId: '',
        assetType: 'weapon',
        traits: [{ name: '', traitType: 'invalid' }],
        rarityLevels: 'not_array',
        categories: [],
        version: -1,
      } as any;

      const validation = sdk.utils.validateAssetSchema(invalidSchema);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);

      // Future timestamp
      const futureStamp: StampData = {
        game_id: 'test_game',
        achievement_type: 'future',
        value: 'impossible',
        timestamp: Math.floor(Date.now() / 1000) + 3600,
      };

      expect(() => {
        sdk.createAddStampTx('saga1player', futureStamp, 'saga1game');
      }).toThrow('Timestamp cannot be in the future');

      // Invalid game registration
      expect(() => {
        sdk.transactions.createRegisterGameTx({
          game_id: '',
          contract_address: '',
          metadata: null,
        } as any, 'saga1admin');
      }).toThrow('Invalid game_id in game registration');
    });
  });

  describe('Performance Testing', () => {
    it('should handle operations efficiently', () => {
      // Large schema validation
      const largeSchema = {
        gameId: 'performance_test',
        assetType: 'character',
        traits: Array.from({ length: 50 }, (_, i) => ({
          name: `trait_${i}`,
          traitType: TraitType.Number,
          description: `Trait ${i}`,
          universal: i < 25,
        })),
        rarityLevels: ['common', 'rare'],
        categories: ['test'],
        version: 1,
      };

      const start = performance.now();
      const validation = sdk.utils.validateAssetSchema(largeSchema);
      const duration = performance.now() - start;

      expect(validation.valid).toBe(true);
      expect(duration).toBeLessThan(100); // Should be fast

      // Bulk transaction creation
      const bulkStamps = Array.from({ length: 20 }, (_, i) => ({
        game_id: 'bulk_test',
        achievement_type: 'bulk',
        value: `item_${i}`,
        timestamp: Math.floor(Date.now() / 1000) - (i * 60),
      }));

      const txStart = performance.now();
      const transactions = bulkStamps.map(stamp => 
        sdk.createAddStampTx('saga1player', stamp, 'saga1game')
      );
      const txDuration = performance.now() - txStart;

      expect(transactions).toHaveLength(20);
      expect(txDuration).toBeLessThan(100);
    });
  });
});