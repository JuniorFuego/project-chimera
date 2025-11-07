import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import * as request from 'supertest';
import { PlayerResolver } from '../player/player.resolver';
import { PlayerService } from '../player/player.service';
import { StampService } from '../stamp/stamp.service';
import { PrismaService } from '../../database/prisma.service';

describe('GraphQL Integration (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: ['.env.test', '.env'],
        }),
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          autoSchemaFile: join(process.cwd(), 'packages/backend/src/graphql/test-schema.gql'),
          sortSchema: true,
          playground: false,
          introspection: true,
        }),
      ],
      providers: [
        PlayerResolver,
        {
          provide: PlayerService,
          useValue: {
            findById: jest.fn().mockResolvedValue(null),
            findByPassportId: jest.fn().mockResolvedValue(null),
            findMany: jest.fn().mockResolvedValue({ edges: [], pageInfo: { hasNextPage: false, hasPreviousPage: false } }),
            searchPlayers: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: StampService,
          useValue: {
            findByPlayer: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            // Mock PrismaService if needed
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GraphQL Schema', () => {
    it('should generate GraphQL schema', async () => {
      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query: `
            query IntrospectionQuery {
              __schema {
                types {
                  name
                  kind
                }
              }
            }
          `,
        })
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.__schema).toBeDefined();
      expect(response.body.data.__schema.types).toBeInstanceOf(Array);
    });

    it('should handle invalid GraphQL queries', async () => {
      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query: 'invalid query',
        })
        .expect(400);

      expect(response.body.errors).toBeDefined();
      expect(response.body.errors[0].message).toContain('Syntax Error');
    });
  });

  describe('GraphQL Playground', () => {
    it('should be disabled in test environment', async () => {
      const response = await request(app.getHttpServer())
        .get('/graphql')
        .expect(405); // Method not allowed when playground is disabled

      expect(response.text).toContain('GET query missing');
    });
  });
});