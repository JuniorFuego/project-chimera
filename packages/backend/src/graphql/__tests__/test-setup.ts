import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { PrismaService } from '../../database/prisma.service';
import { DatabaseModule } from '../../database/database.module';
import { join } from 'path';

export class GraphQLTestSetup {
  static async createTestingModule(modules: any[]): Promise<TestingModule> {
    return Test.createTestingModule({
      imports: [
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          autoSchemaFile: join(process.cwd(), 'packages/backend/src/graphql/test-schema.gql'),
          sortSchema: true,
          playground: false,
          introspection: false,
        }),
        DatabaseModule,
        ...modules,
      ],
    }).compile();
  }

  static async createApp(module: TestingModule): Promise<INestApplication> {
    const app = module.createNestApplication();
    await app.init();
    return app;
  }

  static async seedTestData(prisma: PrismaService) {
    // Clean up existing data
    await prisma.stamp.deleteMany();
    await prisma.gameHistory.deleteMany();
    await prisma.rule.deleteMany();
    await prisma.assetSchema.deleteMany();
    await prisma.player.deleteMany();
    await prisma.game.deleteMany();

    // Create test games
    const game1 = await prisma.game.create({
      data: {
        gameId: 'test-game-1',
        name: 'Test Game 1',
        contractAddress: 'cosmos1testgame1',
        metadata: {
          description: 'A test game for GraphQL testing',
          website: 'https://testgame1.com',
          tags: ['rpg', 'fantasy'],
        },
        active: true,
      },
    });

    const game2 = await prisma.game.create({
      data: {
        gameId: 'test-game-2',
        name: 'Test Game 2',
        contractAddress: 'cosmos1testgame2',
        metadata: {
          description: 'Another test game',
          website: 'https://testgame2.com',
          tags: ['strategy', 'sci-fi'],
        },
        active: true,
      },
    });

    // Create test players
    const player1 = await prisma.player.create({
      data: {
        id: 'cosmos1testplayer1',
        passportId: 'passport-1',
      },
    });

    const player2 = await prisma.player.create({
      data: {
        id: 'cosmos1testplayer2',
        passportId: 'passport-2',
      },
    });

    // Create test stamps
    await prisma.stamp.createMany({
      data: [
        {
          playerId: player1.id,
          gameId: game1.gameId,
          achievementType: 'level_reached',
          value: '10',
          timestamp: new Date('2024-01-01'),
          verified: true,
        },
        {
          playerId: player1.id,
          gameId: game1.gameId,
          achievementType: 'boss_defeated',
          value: 'dragon_king',
          timestamp: new Date('2024-01-02'),
          verified: true,
        },
        {
          playerId: player1.id,
          gameId: game2.gameId,
          achievementType: 'level_reached',
          value: '5',
          timestamp: new Date('2024-01-03'),
          verified: true,
        },
        {
          playerId: player2.id,
          gameId: game1.gameId,
          achievementType: 'level_reached',
          value: '15',
          timestamp: new Date('2024-01-04'),
          verified: true,
        },
      ],
    });

    // Create test game history
    await prisma.gameHistory.createMany({
      data: [
        {
          playerId: player1.id,
          gameId: game1.gameId,
          firstPlayed: new Date('2024-01-01'),
          lastPlayed: new Date('2024-01-02'),
          totalStamps: 2,
        },
        {
          playerId: player1.id,
          gameId: game2.gameId,
          firstPlayed: new Date('2024-01-03'),
          lastPlayed: new Date('2024-01-03'),
          totalStamps: 1,
        },
        {
          playerId: player2.id,
          gameId: game1.gameId,
          firstPlayed: new Date('2024-01-04'),
          lastPlayed: new Date('2024-01-04'),
          totalStamps: 1,
        },
      ],
    });

    // Create test asset schemas
    await prisma.assetSchema.createMany({
      data: [
        {
          gameId: game1.gameId,
          assetType: 'weapon',
          schema: [
            {
              name: 'damage',
              traitType: 'number',
              description: 'Weapon damage',
              universal: true,
            },
            {
              name: 'element',
              traitType: 'enum',
              possibleValues: ['fire', 'water', 'earth', 'air'],
              description: 'Elemental affinity',
              universal: true,
            },
          ],
          rarityLevels: ['common', 'rare', 'epic', 'legendary'],
          categories: ['melee', 'ranged', 'magic'],
          version: 1,
          active: true,
        },
        {
          gameId: game2.gameId,
          assetType: 'ship',
          schema: [
            {
              name: 'speed',
              traitType: 'number',
              description: 'Ship speed',
              universal: false,
            },
            {
              name: 'class',
              traitType: 'enum',
              possibleValues: ['fighter', 'cruiser', 'battleship'],
              description: 'Ship class',
              universal: false,
            },
          ],
          rarityLevels: ['common', 'rare', 'legendary'],
          categories: ['combat', 'transport'],
          version: 1,
          active: true,
        },
      ],
    });

    // Create test rules
    await prisma.rule.createMany({
      data: [
        {
          ruleId: 'test-rule-1',
          gameId: game1.gameId,
          name: 'Level 10 Requirement',
          description: 'Player must reach level 10',
          conditions: [
            {
              conditionType: 'achievement',
              target: 'level_reached',
              operator: 'greater_than',
              value: '9',
              sourceGame: game1.gameId,
            },
          ],
          active: true,
        },
        {
          ruleId: 'test-rule-2',
          gameId: game2.gameId,
          name: 'Cross-Game Rule',
          description: 'Player must have achievements in both games',
          conditions: [
            {
              conditionType: 'stamp_count',
              target: '*',
              operator: 'greater_than',
              value: '0',
              sourceGame: game1.gameId,
              logicalOperator: 'and',
            },
            {
              conditionType: 'stamp_count',
              target: '*',
              operator: 'greater_than',
              value: '0',
              sourceGame: game2.gameId,
            },
          ],
          active: true,
        },
      ],
    });

    return {
      games: [game1, game2],
      players: [player1, player2],
    };
  }

  static async cleanupTestData(prisma: PrismaService) {
    await prisma.stamp.deleteMany();
    await prisma.gameHistory.deleteMany();
    await prisma.rule.deleteMany();
    await prisma.assetSchema.deleteMany();
    await prisma.player.deleteMany();
    await prisma.game.deleteMany();
  }
}