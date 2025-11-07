import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧪 Starting test database seeding...');

  // Clear all data for clean test environment
  console.log('🧹 Clearing all test data...');
  await prisma.blockchainEvent.deleteMany();
  await prisma.gameHistory.deleteMany();
  await prisma.stamp.deleteMany();
  await prisma.rule.deleteMany();
  await prisma.assetSchema.deleteMany();
  await prisma.game.deleteMany();
  await prisma.player.deleteMany();
  await prisma.systemConfig.deleteMany();

  // Minimal test data for unit tests
  console.log('🎯 Seeding minimal test data...');

  // Test game
  await prisma.game.create({
    data: {
      gameId: 'test-game',
      name: 'Test Game',
      contractAddress: 'cosmos1testgame...',
      metadata: {
        description: 'Test game for unit tests',
        genre: 'Test',
        version: '1.0.0',
      },
    },
  });

  // Test player
  await prisma.player.create({
    data: {
      id: 'cosmos1testplayer...',
      passportId: 'test_passport_001',
    },
  });

  // Test asset schema
  await prisma.assetSchema.create({
    data: {
      gameId: 'test-game',
      assetType: 'test-asset',
      schema: {
        traits: [
          {
            name: 'test_trait',
            traitType: 'string',
            description: 'Test trait for testing',
            universal: true,
          },
        ],
      },
      rarityLevels: ['common', 'rare'],
      categories: ['test'],
    },
  });

  // Test stamp
  await prisma.stamp.create({
    data: {
      playerId: 'cosmos1testplayer...',
      gameId: 'test-game',
      achievementType: 'test_achievement',
      value: 'test_value',
      timestamp: new Date('2024-08-01T12:00:00Z'),
      verified: true,
    },
  });

  // Test rule
  await prisma.rule.create({
    data: {
      ruleId: 'test-rule',
      gameId: 'test-game',
      name: 'Test Rule',
      description: 'Test rule for unit tests',
      conditions: [
        {
          conditionType: 'Achievement',
          target: 'test_achievement',
          operator: 'Equals',
          value: 'test_value',
        },
      ],
    },
  });

  // System config for tests
  await prisma.systemConfig.create({
    data: {
      key: 'test_config',
      value: { testMode: true },
    },
  });

  console.log('✅ Test database seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error during test seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });