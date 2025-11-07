import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../../database/prisma.service';
import { PlayerModule } from '../player/player.module';
import { StampModule } from '../stamp/stamp.module';
import { GraphQLTestSetup } from './test-setup';

describe('PlayerResolver (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testData: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await GraphQLTestSetup.createTestingModule([
      PlayerModule,
      StampModule,
    ]);

    app = await GraphQLTestSetup.createApp(moduleFixture);
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    testData = await GraphQLTestSetup.seedTestData(prisma);
  });

  afterAll(async () => {
    await GraphQLTestSetup.cleanupTestData(prisma);
    await app.close();
  });

  describe('player query', () => {
    it('should return player by id', async () => {
      const query = `
        query GetPlayer($id: String!) {
          player(id: $id) {
            id
            passportId
            stamps {
              id
              achievementType
              value
              gameId
            }
            stats {
              totalAchievements
              gamesPlayed
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { id: testData.players[0].id },
        })
        .expect(200);

      expect(response.body.data.player).toBeDefined();
      expect(response.body.data.player.id).toBe(testData.players[0].id);
      expect(response.body.data.player.passportId).toBe('passport-1');
      expect(response.body.data.player.stamps).toHaveLength(3);
      expect(response.body.data.player.stats.totalAchievements).toBe(3);
      expect(response.body.data.player.stats.gamesPlayed).toBe(2);
    });

    it('should return null for non-existent player', async () => {
      const query = `
        query GetPlayer($id: String!) {
          player(id: $id) {
            id
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { id: 'non-existent-player' },
        })
        .expect(200);

      expect(response.body.data.player).toBeNull();
    });
  });

  describe('playerByPassport query', () => {
    it('should return player by passport id', async () => {
      const query = `
        query GetPlayerByPassport($passportId: String!) {
          playerByPassport(passportId: $passportId) {
            id
            passportId
            stamps {
              achievementType
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { passportId: 'passport-1' },
        })
        .expect(200);

      expect(response.body.data.playerByPassport).toBeDefined();
      expect(response.body.data.playerByPassport.id).toBe(testData.players[0].id);
      expect(response.body.data.playerByPassport.stamps).toHaveLength(3);
    });
  });

  describe('players query with pagination', () => {
    it('should return paginated players', async () => {
      const query = `
        query GetPlayers($pagination: PaginationInput) {
          players(pagination: $pagination) {
            edges {
              node {
                id
                passportId
              }
              cursor
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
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

      expect(response.body.data.players.edges).toHaveLength(1);
      expect(response.body.data.players.totalCount).toBe(2);
      expect(response.body.data.players.pageInfo.hasNextPage).toBe(true);
      expect(response.body.data.players.pageInfo.hasPreviousPage).toBe(false);
    });
  });

  describe('searchPlayers query', () => {
    it('should search players by query', async () => {
      const query = `
        query SearchPlayers($criteria: PlayerSearchInput!) {
          searchPlayers(criteria: $criteria) {
            id
            passportId
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            criteria: {
              query: 'passport-1',
            },
          },
        })
        .expect(200);

      expect(response.body.data.searchPlayers).toHaveLength(1);
      expect(response.body.data.searchPlayers[0].passportId).toBe('passport-1');
    });

    it('should filter players by creation date', async () => {
      const query = `
        query SearchPlayers($criteria: PlayerSearchInput!) {
          searchPlayers(criteria: $criteria) {
            id
            passportId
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
                createdAt: {
                  gte: new Date().toISOString(),
                },
              },
            },
          },
        })
        .expect(200);

      expect(response.body.data.searchPlayers).toHaveLength(2);
    });
  });

  describe('player stats calculation', () => {
    it('should calculate correct player statistics', async () => {
      const query = `
        query GetPlayerStats($id: String!) {
          player(id: $id) {
            stats {
              totalAchievements
              gamesPlayed
              rarityBreakdown {
                common
                rare
                epic
                legendary
              }
              categoryBreakdown {
                category
                count
              }
              firstAchievement
              lastActivity
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { id: testData.players[0].id },
        })
        .expect(200);

      const stats = response.body.data.player.stats;
      expect(stats.totalAchievements).toBe(3);
      expect(stats.gamesPlayed).toBe(2);
      expect(stats.categoryBreakdown).toEqual(
        expect.arrayContaining([
          { category: 'level_reached', count: 2 },
          { category: 'boss_defeated', count: 1 },
        ])
      );
      expect(stats.firstAchievement).toBeDefined();
      expect(stats.lastActivity).toBeDefined();
    });
  });
});