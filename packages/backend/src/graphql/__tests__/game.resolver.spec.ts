import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../../database/prisma.service';
import { GameModule } from '../game/game.module';
import { StampModule } from '../stamp/stamp.module';
import { AssetSchemaModule } from '../asset-schema/asset-schema.module';
import { RuleModule } from '../rule/rule.module';
import { GraphQLTestSetup } from './test-setup';

describe('GameResolver (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testData: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await GraphQLTestSetup.createTestingModule([
      GameModule,
      StampModule,
      AssetSchemaModule,
      RuleModule,
    ]);

    app = await GraphQLTestSetup.createApp(moduleFixture);
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    testData = await GraphQLTestSetup.seedTestData(prisma);
  });

  afterAll(async () => {
    await GraphQLTestSetup.cleanupTestData(prisma);
    await app.close();
  });

  describe('game query', () => {
    it('should return game by id', async () => {
      const query = `
        query GetGame($id: String!) {
          game(id: $id) {
            id
            gameId
            name
            contractAddress
            active
            totalPlayers
            totalStamps
            metadata {
              description
              website
              tags
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { id: testData.games[0].id },
        })
        .expect(200);

      expect(response.body.data.game).toBeDefined();
      expect(response.body.data.game.gameId).toBe('test-game-1');
      expect(response.body.data.game.name).toBe('Test Game 1');
      expect(response.body.data.game.active).toBe(true);
      expect(response.body.data.game.totalPlayers).toBe(2);
      expect(response.body.data.game.totalStamps).toBe(3);
      expect(response.body.data.game.metadata.tags).toEqual(['rpg', 'fantasy']);
    });

    it('should return null for non-existent game', async () => {
      const query = `
        query GetGame($id: String!) {
          game(id: $id) {
            id
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { id: 'non-existent-game' },
        })
        .expect(200);

      expect(response.body.data.game).toBeNull();
    });
  });

  describe('gameByGameId query', () => {
    it('should return game by gameId', async () => {
      const query = `
        query GetGameByGameId($gameId: String!) {
          gameByGameId(gameId: $gameId) {
            id
            gameId
            name
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { gameId: 'test-game-1' },
        })
        .expect(200);

      expect(response.body.data.gameByGameId).toBeDefined();
      expect(response.body.data.gameByGameId.gameId).toBe('test-game-1');
    });
  });

  describe('games query with pagination', () => {
    it('should return paginated games', async () => {
      const query = `
        query GetGames($pagination: PaginationInput) {
          games(pagination: $pagination) {
            edges {
              node {
                id
                gameId
                name
              }
              cursor
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
            }
            totalCount
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { pagination: { first: 1 } },
        })
        .expect(200);

      expect(response.body.data.games.edges).toHaveLength(1);
      expect(response.body.data.games.totalCount).toBe(2);
      expect(response.body.data.games.pageInfo.hasNextPage).toBe(true);
    });
  });

  describe('searchGames query', () => {
    it('should search games by name', async () => {
      const query = `
        query SearchGames($criteria: GameSearchInput!) {
          searchGames(criteria: $criteria) {
            gameId
            name
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            criteria: {
              query: 'Test Game 1',
            },
          },
        })
        .expect(200);

      expect(response.body.data.searchGames).toHaveLength(1);
      expect(response.body.data.searchGames[0].name).toBe('Test Game 1');
    });

    it('should filter games by active status', async () => {
      const query = `
        query SearchGames($criteria: GameSearchInput!) {
          searchGames(criteria: $criteria) {
            gameId
            active
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            criteria: {
              filter: {
                active: {
                  equals: true,
                },
              },
            },
          },
        })
        .expect(200);

      expect(response.body.data.searchGames).toHaveLength(2);
      expect(response.body.data.searchGames.every((game: any) => game.active)).toBe(true);
    });
  });

  describe('game relationships', () => {
    it('should resolve game stamps', async () => {
      const query = `
        query GetGameWithStamps($gameId: String!) {
          gameByGameId(gameId: $gameId) {
            gameId
            stamps(limit: 10) {
              id
              achievementType
              value
              playerId
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { gameId: 'test-game-1' },
        })
        .expect(200);

      expect(response.body.data.gameByGameId.stamps).toHaveLength(3);
      expect(response.body.data.gameByGameId.stamps[0]).toHaveProperty('achievementType');
    });

    it('should resolve game asset schemas', async () => {
      const query = `
        query GetGameWithAssetSchemas($gameId: String!) {
          gameByGameId(gameId: $gameId) {
            gameId
            assetSchemas {
              id
              assetType
              version
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { gameId: 'test-game-1' },
        })
        .expect(200);

      expect(response.body.data.gameByGameId.assetSchemas).toHaveLength(1);
      expect(response.body.data.gameByGameId.assetSchemas[0].assetType).toBe('weapon');
    });

    it('should resolve game rules', async () => {
      const query = `
        query GetGameWithRules($gameId: String!) {
          gameByGameId(gameId: $gameId) {
            gameId
            rules {
              ruleId
              name
              active
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { gameId: 'test-game-1' },
        })
        .expect(200);

      expect(response.body.data.gameByGameId.rules).toHaveLength(1);
      expect(response.body.data.gameByGameId.rules[0].ruleId).toBe('test-rule-1');
    });
  });
});