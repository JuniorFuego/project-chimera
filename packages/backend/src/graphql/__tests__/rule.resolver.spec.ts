import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../../database/prisma.service';
import { RuleModule } from '../rule/rule.module';
import { GraphQLTestSetup } from './test-setup';

describe('RuleResolver (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testData: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await GraphQLTestSetup.createTestingModule([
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

  describe('rule query', () => {
    it('should return rule by ruleId', async () => {
      const query = `
        query GetRuleByRuleId($ruleId: String!) {
          ruleByRuleId(ruleId: $ruleId) {
            ruleId
            name
            description
            active
            conditions {
              conditionType
              target
              operator
              value
              sourceGame
            }
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { ruleId: 'test-rule-1' },
        })
        .expect(200);

      expect(response.body.data.ruleByRuleId).toBeDefined();
      expect(response.body.data.ruleByRuleId.ruleId).toBe('test-rule-1');
      expect(response.body.data.ruleByRuleId.name).toBe('Level 10 Requirement');
      expect(response.body.data.ruleByRuleId.conditions).toHaveLength(1);
      expect(response.body.data.ruleByRuleId.conditions[0].conditionType).toBe('ACHIEVEMENT');
    });
  });

  describe('gameRules query', () => {
    it('should return rules for a specific game', async () => {
      const query = `
        query GetGameRules($gameId: String!) {
          gameRules(gameId: $gameId) {
            ruleId
            name
            gameId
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

      expect(response.body.data.gameRules).toHaveLength(1);
      expect(response.body.data.gameRules[0].ruleId).toBe('test-rule-1');
    });

    it('should filter rules by active status', async () => {
      const query = `
        query GetGameRules($gameId: String!, $active: Boolean) {
          gameRules(gameId: $gameId, active: $active) {
            ruleId
            active
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: { gameId: 'test-game-1', active: true },
        })
        .expect(200);

      expect(response.body.data.gameRules).toHaveLength(1);
      expect(response.body.data.gameRules[0].active).toBe(true);
    });
  });

  describe('evaluateRule query', () => {
    it('should evaluate rule for player with matching conditions', async () => {
      const query = `
        query EvaluateRule($input: RuleEvaluationInput!) {
          evaluateRule(input: $input) {
            ruleId
            playerId
            result
            error
            evaluatedAt
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            input: {
              ruleId: 'test-rule-1',
              playerId: testData.players[0].id, // Player with level 10
            },
          },
        })
        .expect(200);

      expect(response.body.data.evaluateRule.result).toBe(true);
      expect(response.body.data.evaluateRule.error).toBeNull();
    });

    it('should evaluate rule for player without matching conditions', async () => {
      const query = `
        query EvaluateRule($input: RuleEvaluationInput!) {
          evaluateRule(input: $input) {
            ruleId
            playerId
            result
            error
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            input: {
              ruleId: 'test-rule-1',
              playerId: testData.players[1].id, // Player with level 15 (should pass)
            },
          },
        })
        .expect(200);

      expect(response.body.data.evaluateRule.result).toBe(true);
    });

    it('should handle non-existent rule', async () => {
      const query = `
        query EvaluateRule($input: RuleEvaluationInput!) {
          evaluateRule(input: $input) {
            result
            error
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            input: {
              ruleId: 'non-existent-rule',
              playerId: testData.players[0].id,
            },
          },
        })
        .expect(200);

      expect(response.body.data.evaluateRule.result).toBe(false);
      expect(response.body.data.evaluateRule.error).toBe('Rule not found');
    });
  });

  describe('evaluateRuleSimple query', () => {
    it('should return boolean result for rule evaluation', async () => {
      const query = `
        query EvaluateRuleSimple($ruleId: String!, $playerId: String!) {
          evaluateRuleSimple(ruleId: $ruleId, playerId: $playerId)
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            ruleId: 'test-rule-1',
            playerId: testData.players[0].id,
          },
        })
        .expect(200);

      expect(typeof response.body.data.evaluateRuleSimple).toBe('boolean');
      expect(response.body.data.evaluateRuleSimple).toBe(true);
    });
  });

  describe('complex rule evaluation', () => {
    it('should evaluate cross-game rule with AND conditions', async () => {
      const query = `
        query EvaluateRule($input: RuleEvaluationInput!) {
          evaluateRule(input: $input) {
            result
            error
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            input: {
              ruleId: 'test-rule-2', // Cross-game rule
              playerId: testData.players[0].id, // Player with stamps in both games
            },
          },
        })
        .expect(200);

      expect(response.body.data.evaluateRule.result).toBe(true);
      expect(response.body.data.evaluateRule.error).toBeNull();
    });

    it('should fail cross-game rule for player with stamps in only one game', async () => {
      const query = `
        query EvaluateRule($input: RuleEvaluationInput!) {
          evaluateRule(input: $input) {
            result
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query,
          variables: {
            input: {
              ruleId: 'test-rule-2',
              playerId: testData.players[1].id, // Player with stamps in only one game
            },
          },
        })
        .expect(200);

      expect(response.body.data.evaluateRule.result).toBe(false);
    });
  });

  describe('rules pagination', () => {
    it('should return paginated rules', async () => {
      const query = `
        query GetRules($pagination: PaginationInput) {
          rules(pagination: $pagination) {
            edges {
              node {
                ruleId
                name
              }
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

      expect(response.body.data.rules.edges).toHaveLength(1);
      expect(response.body.data.rules.totalCount).toBe(2);
      expect(response.body.data.rules.pageInfo.hasNextPage).toBe(true);
    });
  });
});