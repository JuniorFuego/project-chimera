import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data in development
  if (process.env.NODE_ENV === 'development') {
    console.log('🧹 Clearing existing data...');
    await prisma.blockchainEvent.deleteMany();
    await prisma.gameHistory.deleteMany();
    await prisma.stamp.deleteMany();
    await prisma.rule.deleteMany();
    await prisma.assetSchema.deleteMany();
    await prisma.game.deleteMany();
    await prisma.player.deleteMany();
    await prisma.systemConfig.deleteMany();
  }

  // Seed system configuration
  console.log('⚙️ Seeding system configuration...');
  await prisma.systemConfig.upsert({
    where: { key: 'indexer_last_block' },
    update: {},
    create: {
      key: 'indexer_last_block',
      value: { blockHeight: 0 },
    },
  });

  await prisma.systemConfig.upsert({
    where: { key: 'platform_settings' },
    update: {},
    create: {
      key: 'platform_settings',
      value: {
        maxStampsPerPlayer: 10000,
        maxRulesPerGame: 1000,
        enableCaching: true,
        cacheExpiryMinutes: 15,
      },
    },
  });

  // Seed sample games
  console.log('🎮 Seeding sample games...');
  const sampleGames = [
    {
      gameId: 'cosmic-raiders',
      name: 'Cosmic Raiders',
      contractAddress: 'cosmos1cosmic123...',
      metadata: {
        description: 'Epic space exploration and combat game',
        genre: 'Action RPG',
        website: 'https://cosmic-raiders.game',
        logoUrl: 'https://cosmic-raiders.game/logo.png',
        developer: 'Stellar Studios',
        version: '1.0.0',
      },
    },
    {
      gameId: 'mystic-realms',
      name: 'Mystic Realms',
      contractAddress: 'cosmos1mystic456...',
      metadata: {
        description: 'Fantasy world with magical creatures and quests',
        genre: 'MMORPG',
        website: 'https://mystic-realms.game',
        logoUrl: 'https://mystic-realms.game/logo.png',
        developer: 'Arcane Interactive',
        version: '2.1.0',
      },
    },
    {
      gameId: 'cyber-nexus',
      name: 'Cyber Nexus',
      contractAddress: 'cosmos1cyber789...',
      metadata: {
        description: 'Cyberpunk strategy and resource management',
        genre: 'Strategy',
        website: 'https://cyber-nexus.game',
        logoUrl: 'https://cyber-nexus.game/logo.png',
        developer: 'Neon Games',
        version: '1.5.2',
      },
    },
  ];

  for (const gameData of sampleGames) {
    await prisma.game.upsert({
      where: { gameId: gameData.gameId },
      update: {},
      create: gameData,
    });
  }

  // Seed asset schemas
  console.log('🏺 Seeding asset schemas...');
  const assetSchemas = [
    {
      gameId: 'cosmic-raiders',
      assetType: 'weapon',
      schema: {
        traits: [
          {
            name: 'damage_type',
            traitType: 'enum',
            possibleValues: ['kinetic', 'energy', 'plasma', 'quantum'],
            description: 'Type of damage dealt by the weapon',
            universal: true,
          },
          {
            name: 'attack_power',
            traitType: 'number',
            description: 'Base attack power of the weapon',
            universal: true,
          },
          {
            name: 'elemental_affinity',
            traitType: 'enum',
            possibleValues: ['fire', 'ice', 'lightning', 'void'],
            description: 'Elemental properties of the weapon',
            universal: true,
          },
        ],
      },
      rarityLevels: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
      categories: ['melee', 'ranged', 'heavy'],
    },
    {
      gameId: 'mystic-realms',
      assetType: 'character',
      schema: {
        traits: [
          {
            name: 'class',
            traitType: 'enum',
            possibleValues: ['warrior', 'mage', 'rogue', 'cleric'],
            description: 'Character class',
            universal: false,
          },
          {
            name: 'level',
            traitType: 'number',
            description: 'Character level',
            universal: true,
          },
          {
            name: 'elemental_affinity',
            traitType: 'enum',
            possibleValues: ['fire', 'water', 'earth', 'air', 'spirit'],
            description: 'Elemental affinity',
            universal: true,
          },
        ],
      },
      rarityLevels: ['common', 'rare', 'epic', 'legendary', 'mythic'],
      categories: ['humanoid', 'beast', 'elemental', 'undead'],
    },
  ];

  for (const schema of assetSchemas) {
    await prisma.assetSchema.upsert({
      where: {
        gameId_assetType_version: {
          gameId: schema.gameId,
          assetType: schema.assetType,
          version: 1,
        },
      },
      update: {},
      create: schema,
    });
  }

  // Seed sample players
  console.log('👥 Seeding sample players...');
  const samplePlayers = [
    {
      id: 'cosmos1player1abc...',
      passportId: 'passport_001',
    },
    {
      id: 'cosmos1player2def...',
      passportId: 'passport_002',
    },
    {
      id: 'cosmos1player3ghi...',
      passportId: 'passport_003',
    },
  ];

  for (const player of samplePlayers) {
    await prisma.player.upsert({
      where: { id: player.id },
      update: {},
      create: player,
    });
  }

  // Seed sample stamps (achievements)
  console.log('🏆 Seeding sample stamps...');
  const sampleStamps = [
    {
      playerId: 'cosmos1player1abc...',
      gameId: 'cosmic-raiders',
      achievementType: 'level_reached',
      value: '25',
      metadata: JSON.stringify({ experience: 125000, location: 'Nebula Station' }),
      timestamp: new Date('2024-08-01T10:00:00Z'),
      verified: true,
      blockHeight: BigInt(1000001),
      txHash: '0x123abc...',
    },
    {
      playerId: 'cosmos1player1abc...',
      gameId: 'cosmic-raiders',
      achievementType: 'boss_defeated',
      value: 'void_emperor',
      metadata: JSON.stringify({ difficulty: 'nightmare', time_taken: 1847 }),
      timestamp: new Date('2024-08-15T14:30:00Z'),
      verified: true,
      blockHeight: BigInt(1000500),
      txHash: '0x456def...',
    },
    {
      playerId: 'cosmos1player2def...',
      gameId: 'mystic-realms',
      achievementType: 'quest_completed',
      value: 'dragon_slayer',
      metadata: JSON.stringify({ dragon_type: 'ancient_red', reward_tier: 'legendary' }),
      timestamp: new Date('2024-08-20T16:45:00Z'),
      verified: true,
      blockHeight: BigInt(1001000),
      txHash: '0x789ghi...',
    },
  ];

  for (const stamp of sampleStamps) {
    await prisma.stamp.create({
      data: stamp,
    });
  }

  // Seed game history
  console.log('📊 Seeding game history...');
  await prisma.gameHistory.create({
    data: {
      playerId: 'cosmos1player1abc...',
      gameId: 'cosmic-raiders',
      firstPlayed: new Date('2024-07-15T08:00:00Z'),
      lastPlayed: new Date('2024-08-15T14:30:00Z'),
      totalStamps: 2,
    },
  });

  await prisma.gameHistory.create({
    data: {
      playerId: 'cosmos1player2def...',
      gameId: 'mystic-realms',
      firstPlayed: new Date('2024-08-01T12:00:00Z'),
      lastPlayed: new Date('2024-08-20T16:45:00Z'),
      totalStamps: 1,
    },
  });

  // Seed sample rules
  console.log('📋 Seeding sample rules...');
  const sampleRules = [
    {
      ruleId: 'cosmic_veteran_unlock',
      gameId: 'mystic-realms',
      name: 'Cosmic Veteran Unlock',
      description: 'Unlock special content for players who reached level 20+ in Cosmic Raiders',
      conditions: [
        {
          conditionType: 'Achievement',
          target: 'level_reached',
          operator: 'GreaterThan',
          value: '20',
          sourceGame: 'cosmic-raiders',
        },
      ],
    },
    {
      ruleId: 'cross_game_warrior',
      gameId: 'cyber-nexus',
      name: 'Cross-Game Warrior',
      description: 'Special rewards for players who defeated bosses in multiple games',
      conditions: [
        {
          conditionType: 'Achievement',
          target: 'boss_defeated',
          operator: 'HasAny',
          value: 'any',
          sourceGame: 'cosmic-raiders',
          logicalOperator: 'AND',
        },
        {
          conditionType: 'Achievement',
          target: 'quest_completed',
          operator: 'Contains',
          value: 'dragon',
          sourceGame: 'mystic-realms',
        },
      ],
    },
  ];

  for (const rule of sampleRules) {
    await prisma.rule.upsert({
      where: { ruleId: rule.ruleId },
      update: {},
      create: rule,
    });
  }

  // Seed sample blockchain events
  console.log('⛓️ Seeding sample blockchain events...');
  const sampleEvents = [
    {
      eventType: 'stamp_added',
      blockHeight: BigInt(1000001),
      txHash: '0x123abc...',
      eventData: {
        player: 'cosmos1player1abc...',
        gameId: 'cosmic-raiders',
        achievementType: 'level_reached',
        value: '25',
      },
      processed: true,
      processedAt: new Date('2024-08-01T10:01:00Z'),
    },
    {
      eventType: 'game_registered',
      blockHeight: BigInt(999500),
      txHash: '0xabc123...',
      eventData: {
        gameId: 'cosmic-raiders',
        contractAddress: 'cosmos1cosmic123...',
        name: 'Cosmic Raiders',
      },
      processed: true,
      processedAt: new Date('2024-07-30T09:00:00Z'),
    },
  ];

  for (const event of sampleEvents) {
    await prisma.blockchainEvent.create({
      data: event,
    });
  }

  console.log('✅ Database seeding completed successfully!');
  console.log(`
📊 Seeded data summary:
- ${sampleGames.length} games
- ${assetSchemas.length} asset schemas  
- ${samplePlayers.length} players
- ${sampleStamps.length} stamps
- 2 game history records
- ${sampleRules.length} rules
- ${sampleEvents.length} blockchain events
- 2 system config entries
  `);
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });