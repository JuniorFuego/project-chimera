# Chimera SDK

The official TypeScript SDK for Project Chimera - Web3 Gaming Interoperability Platform.

## Overview

The Chimera SDK provides a comprehensive interface for game developers to integrate with the Project Chimera ecosystem. It enables:

- **Universal Player Identity**: Create and manage cross-game player passports
- **Achievement Tracking**: Record player achievements that persist across games
- **Cross-Game Rules**: Define and evaluate rules that work across multiple games
- **Asset Interoperability**: Register and query universal asset schemas
- **Game Registration**: Register games in the Chimera ecosystem

## Installation

```bash
npm install @chimera/sdk
```

## Quick Start

```typescript
import { ChimeraSDK } from '@chimera/sdk';

// Initialize the SDK
const sdk = new ChimeraSDK({
  rpcEndpoint: 'https://saga-testnet-rpc.polkachu.com',
  graphqlEndpoint: 'http://localhost:3001/graphql',
  contracts: {
    chimeraId: 'saga1chimeraid...',
    chimeraRegistry: 'saga1registry...',
    cScriptEngine: 'saga1engine...',
  },
});

// Connect to the blockchain (required for on-chain operations)
await sdk.connect();
```

## Core Features

### 1. Player Passport Management

#### Get Player Data (from GraphQL indexer - fast)
```typescript
const playerData = await sdk.passport.getData('saga1player123...');
console.log(`Player has ${playerData.stats.totalAchievements} achievements`);
```

#### Get On-Chain Data (from smart contract - real-time)
```typescript
const onChainData = await sdk.passport.getOnChainData('saga1player123...');
console.log(`Passport ID: ${onChainData.passport_id}`);
```

#### Get Player Stamps
```typescript
// Get all stamps for a player
const allStamps = await sdk.passport.getStamps('saga1player123...');

// Get stamps for a specific game
const gameStamps = await sdk.passport.getStamps('saga1player123...', 'my_game_id');
```

### 2. Recording Achievements

```typescript
import { StampData } from '@chimera/sdk';

// Create achievement data
const achievement: StampData = {
  game_id: 'dragon_quest_saga',
  achievement_type: 'boss_defeated',
  value: 'ancient_dragon',
  metadata: JSON.stringify({
    boss_level: 75,
    damage_dealt: 50000,
    time_taken: 180,
    party_size: 4
  }),
  timestamp: Math.floor(Date.now() / 1000),
};

// Create transaction (must be signed by your game's whitelisted contract)
const tx = sdk.createAddStampTx(
  'saga1player123...', // Player address
  achievement,
  'saga1game456...'   // Your game's contract address
);

// Sign and broadcast the transaction using your preferred signing method
```

### 3. Game Registration

```typescript
import { GameRegistration } from '@chimera/sdk';

const gameRegistration: GameRegistration = {
  game_id: 'my_awesome_game',
  contract_address: 'saga1mygame123...',
  metadata: {
    name: 'My Awesome Game',
    description: 'A revolutionary Web3 game',
    website: 'https://mygame.com',
    category: 'RPG',
    tags: ['fantasy', 'multiplayer'],
    version: '1.0.0',
  },
};

const tx = sdk.transactions.createRegisterGameTx(
  gameRegistration,
  'saga1admin...' // Admin address
);
```

### 4. Asset Schema Registration

```typescript
import { AssetSchemaRegistration, TraitType } from '@chimera/sdk';

const weaponSchema: AssetSchemaRegistration = {
  game_id: 'my_awesome_game',
  asset_type: 'weapon',
  schema: {
    gameId: 'my_awesome_game',
    assetType: 'weapon',
    traits: [
      {
        name: 'damage',
        traitType: TraitType.Number,
        description: 'Base damage value',
        universal: true, // Can be understood by other games
      },
      {
        name: 'weapon_type',
        traitType: TraitType.Enum,
        possibleValues: ['sword', 'axe', 'bow', 'staff'],
        description: 'Type of weapon',
        universal: true,
      },
    ],
    rarityLevels: ['common', 'rare', 'epic', 'legendary'],
    categories: ['melee', 'ranged'],
    version: 1,
  },
};

const tx = sdk.transactions.createRegisterAssetSchemaTx(
  weaponSchema,
  'saga1mygame123...' // Your game's address
);
```

### 5. Cross-Game Rules

```typescript
import { RuleData, ConditionType, Operator } from '@chimera/sdk';

// Create a rule that unlocks content based on achievements from other games
const unlockRule: RuleData = {
  rule_id: 'legendary_weapon_unlock',
  game_id: 'my_awesome_game',
  name: 'Legendary Weapon Access',
  description: 'Unlock legendary weapons for experienced players',
  conditions: [
    {
      conditionType: ConditionType.StampCount,
      target: 'boss_defeated',
      operator: Operator.GreaterThan,
      value: '10',
    },
  ],
};

const tx = sdk.transactions.createAddRuleTx(
  unlockRule,
  'saga1mygame123...'
);
```

#### Evaluate Rules

```typescript
// Simple boolean evaluation
const canUnlock = await sdk.rules.evaluate('legendary_weapon_unlock', 'saga1player123...');

// Detailed evaluation with explanation
const result = await sdk.rules.evaluateDetailed('legendary_weapon_unlock', 'saga1player123...');
console.log(`Can unlock: ${result.result}, Details: ${result.details}`);
```

### 6. Game Data Queries

```typescript
// Get game information
const gameData = await sdk.games.getData('my_awesome_game');

// Check if a contract is whitelisted
const isWhitelisted = await sdk.games.isWhitelisted('saga1somecontract...');

// List all registered games
const games = await sdk.games.listGames(50); // Limit to 50 results
```

### 7. Asset Schema Queries

```typescript
// Get specific asset schema
const weaponSchema = await sdk.assetSchemas.getSchema('my_game', 'weapon');

// Get universal traits that work across all games
const universalTraits = await sdk.assetSchemas.getUniversalTraits();
```

## Configuration Management

```typescript
// Get current configuration
const config = sdk.getConfig();

// Update configuration
sdk.updateConfig({
  rpcEndpoint: 'https://saga-mainnet-rpc.polkachu.com',
  graphqlEndpoint: 'https://api.chimera.game/graphql',
});
```

## Error Handling

The SDK uses a comprehensive error system with specific error codes:

```typescript
import { ChimeraError, ErrorCodes } from '@chimera/sdk';

try {
  const result = await sdk.passport.getData('invalid_address');
} catch (error) {
  if (error instanceof ChimeraError) {
    switch (error.code) {
      case ErrorCodes.NOT_FOUND:
        console.log('Player not found');
        break;
      case ErrorCodes.NETWORK_ERROR:
        console.log('Network connection failed');
        break;
      case ErrorCodes.VALIDATION_ERROR:
        console.log('Invalid input data');
        break;
      default:
        console.log('Unknown error:', error.message);
    }
  }
}
```

## Validation

The SDK includes comprehensive validation for all data types:

```typescript
// Stamp validation
const validStamp: StampData = {
  game_id: 'my_game',           // Required, non-empty string
  achievement_type: 'level_up', // Required, non-empty string
  value: '50',                  // Required, non-empty string
  timestamp: Math.floor(Date.now() / 1000), // Must be within last year, not in future
  metadata: '{"level": 50}',    // Optional JSON string
};

// The SDK will automatically validate and throw descriptive errors for invalid data
```

## Advanced SDK Utilities

### Asset Schema Validation

The SDK provides comprehensive utilities for validating and working with asset schemas:

```typescript
import { TraitType } from '@chimera/sdk';

// Validate an asset schema
const weaponSchema = {
  gameId: 'my_game',
  assetType: 'weapon',
  traits: [
    {
      name: 'damage',
      traitType: TraitType.Number,
      description: 'Base damage value',
      universal: true,
    },
    {
      name: 'element',
      traitType: TraitType.Enum,
      possibleValues: ['fire', 'water', 'earth'],
      description: 'Elemental type',
      universal: true,
    },
  ],
  rarityLevels: ['common', 'rare', 'legendary'],
  categories: ['melee', 'ranged'],
  version: 1,
};

const validation = sdk.utils.validateAssetSchema(weaponSchema);
if (!validation.valid) {
  console.error('Schema validation errors:', validation.errors);
}
```

### Cross-Game Asset Trait Mapping

Map assets between different games for interoperability:

```typescript
// Define schemas for two different games
const medievalGameSchema = {
  gameId: 'medieval_quest',
  assetType: 'weapon',
  traits: [
    { name: 'damage', traitType: TraitType.Number, universal: true },
    { name: 'weapon_type', traitType: TraitType.Enum, universal: true },
    { name: 'enchantment', traitType: TraitType.String, universal: false },
  ],
  // ... other schema properties
};

const scifiGameSchema = {
  gameId: 'space_battle',
  assetType: 'weapon',
  traits: [
    { name: 'dmg', traitType: TraitType.Number, universal: true }, // Different name
    { name: 'type', traitType: TraitType.String, universal: true },
    { name: 'energy_cost', traitType: TraitType.Number, universal: false },
  ],
  // ... other schema properties
};

// Asset from medieval game
const medievalSword = {
  damage: 150,
  weapon_type: 'sword',
  enchantment: 'fire_damage_+10',
};

// Map to sci-fi game format
const mappingResult = sdk.utils.mapTraitsBetweenSchemas(
  medievalSword,
  medievalGameSchema,
  scifiGameSchema
);

console.log('Mapped asset:', mappingResult.mappedAsset);
// { dmg: 150, type: 'sword' }
console.log('Unmapped traits:', mappingResult.unmappedTraits);
// ['enchantment'] - game-specific trait
```

### Asset Schema Compatibility Analysis

Analyze compatibility between different games' asset schemas:

```typescript
// Find compatible traits between two schemas
const compatibility = sdk.utils.findCompatibleTraits(schema1, schema2);

console.log(`Found ${compatibility.compatible.length} compatible traits:`);
compatibility.compatible.forEach(match => {
  console.log(`  ${match.trait1} ↔ ${match.trait2} (${match.reason})`);
});

// Generate detailed compatibility report
const report = await sdk.utils.generateCompatibilityReport(
  'medieval_quest',
  'space_battle',
  'weapon'
);

console.log(`Compatibility Score: ${report.compatibility_score * 100}%`);
console.log('Suggestions:', report.details.suggestions);
```

### Trait Value Conversion and Aliases

```typescript
// Convert values between different trait types
const numericValue = sdk.utils.convertTraitValue('123', 'number'); // 123
const stringValue = sdk.utils.convertTraitValue(true, 'string'); // 'true'
const booleanValue = sdk.utils.convertTraitValue('1', 'boolean'); // true

// Get trait aliases for better mapping
const damageAliases = sdk.utils.getTraitAliases('damage');
// ['dmg', 'attack', 'power', 'strength']

const defenseAliases = sdk.utils.getTraitAliases('defense');
// ['def', 'armor', 'protection', 'shield']

// Check type compatibility
const compatible = sdk.utils.areTypesCompatible('number', 'string'); // true
```

## Developer Workflows

### Complete Game Integration Workflow

Here's a step-by-step guide for integrating your game with Project Chimera:

#### 1. Game Registration

```typescript
// Register your game with the admin
const gameRegistration: GameRegistration = {
  game_id: 'my_awesome_game',
  contract_address: 'saga1mygame123...',
  metadata: {
    name: 'My Awesome Game',
    description: 'A revolutionary Web3 game',
    website: 'https://mygame.com',
    category: 'RPG',
    tags: ['fantasy', 'multiplayer'],
    version: '1.0.0',
  },
};

const registrationTx = sdk.transactions.createRegisterGameTx(
  gameRegistration,
  'saga1admin...'
);
```

#### 2. Recording Player Achievements

```typescript
// When players achieve something in your game
const stamp: StampData = {
  game_id: 'my_awesome_game',
  achievement_type: 'level_reached',
  value: '25',
  metadata: JSON.stringify({
    class: 'warrior',
    location: 'Dragon Valley',
    xp_gained: 15000,
  }),
  timestamp: Math.floor(Date.now() / 1000),
};

const tx = sdk.createAddStampTx(
  playerAddress,
  stamp,
  'saga1mygame123...'
);
```

#### 3. Querying Cross-Game Data

```typescript
// Check what a player has achieved in other games
const playerData = await sdk.passport.getData(playerAddress);
console.log(`Total achievements: ${playerData.stats.totalAchievements}`);

// Evaluate rules for bonuses
const qualifiesForBonus = await sdk.rules.evaluate(
  'veteran_player_benefits',
  playerAddress
);
```

### RPG Achievement System

```typescript
// Player levels up
const levelUp: StampData = {
  game_id: 'fantasy_realm',
  achievement_type: 'level_reached',
  value: '25',
  metadata: JSON.stringify({
    class: 'mage',
    xp_gained: 15000,
    location: 'mystic_forest',
  }),
  timestamp: Math.floor(Date.now() / 1000),
};

const tx = sdk.createAddStampTx(playerAddress, levelUp, gameAddress);
```

### Trading Card Game Tournament

```typescript
// Tournament victory
const tournament: StampData = {
  game_id: 'cosmic_cards',
  achievement_type: 'tournament_victory',
  value: 'regional_championship',
  metadata: JSON.stringify({
    participants: 128,
    deck_type: 'aggro_fire',
    win_rate: 0.85,
  }),
  timestamp: Math.floor(Date.now() / 1000),
};

const tx = sdk.createAddStampTx(playerAddress, tournament, gameAddress);
```

### Cross-Game Unlock Rule

```typescript
// Unlock special content for players who have won tournaments in any game
const tournamentRule: RuleData = {
  rule_id: 'tournament_champion_unlock',
  game_id: 'my_game',
  name: 'Champion Content',
  description: 'Special content for tournament champions',
  conditions: [
    {
      conditionType: ConditionType.Achievement,
      target: 'tournament_victory',
      operator: Operator.HasAny,
      value: 'any',
    },
  ],
};
```

## Best Practices

### 1. Achievement Design
- Use descriptive `achievement_type` values (e.g., 'boss_defeated', 'level_reached')
- Include relevant metadata in JSON format
- Use consistent value formats within achievement types

### 2. Universal Traits
- Design asset traits that can be understood by other games
- Use common naming conventions (e.g., 'damage', 'rarity', 'element')
- Provide clear descriptions for all traits

### 3. Rule Design
- Create rules that enhance player experience across games
- Use meaningful rule names and descriptions
- Test rule evaluation thoroughly

### 4. Error Handling
- Always wrap SDK calls in try-catch blocks
- Handle specific error codes appropriately
- Provide user-friendly error messages

## TypeScript Support

The SDK is built with TypeScript and provides full type safety:

```typescript
import type { 
  PlayerPassport, 
  StampData, 
  GameRegistration,
  AssetSchema,
  RuleData 
} from '@chimera/sdk';

// All types are exported and fully documented
```

## Testing

The SDK includes comprehensive unit and integration tests:

```bash
# Run all tests
npm test

# Run specific test file
npm test -- integration.test.ts

# Run tests in watch mode
npm run test:watch
```

## Contributing

We welcome contributions to the Chimera SDK! Please see our [Contributing Guide](../../CONTRIBUTING.md) for details.

## License

MIT License - see [LICENSE](../../LICENSE) for details.

## Support

- **Documentation**: [docs.chimera.game](https://docs.chimera.game)
- **Discord**: [Chimera Community](https://discord.gg/chimera)
- **GitHub Issues**: [Report bugs or request features](https://github.com/chimera-protocol/issues)

---

Built with ❤️ by the Chimera Team