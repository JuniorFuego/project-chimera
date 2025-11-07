import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';
import { DatabaseHealthService } from './database-health.service';
import { DatabaseModule } from './database.module';

describe('Database Module', () => {
  let module: TestingModule;
  let prismaService: PrismaService;
  let healthService: DatabaseHealthService;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile();

    prismaService = module.get<PrismaService>(PrismaService);
    healthService = module.get<DatabaseHealthService>(DatabaseHealthService);
  });

  afterAll(async () => {
    await module.close();
  });

  describe('PrismaService', () => {
    it('should be defined', () => {
      expect(prismaService).toBeDefined();
    });

    it('should connect to database', async () => {
      const isHealthy = await prismaService.isHealthy();
      expect(isHealthy).toBe(true);
    });

    it('should execute transactions', async () => {
      const result = await prismaService.executeTransaction(async (prisma) => {
        // Test transaction with a simple query
        const count = await prisma.player.count();
        return count;
      });

      expect(typeof result).toBe('number');
    });
  });

  describe('DatabaseHealthService', () => {
    it('should be defined', () => {
      expect(healthService).toBeDefined();
    });

    it('should check database health', async () => {
      const health = await healthService.checkHealth();
      
      expect(health).toBeDefined();
      expect(health.status).toBe('healthy');
      expect(health.details.connection).toBe(true);
      expect(Array.isArray(health.details.tables)).toBe(true);
      expect(typeof health.latency).toBe('number');
    });

    it('should get connection stats', async () => {
      const stats = await healthService.getConnectionStats();
      expect(stats).toBeDefined();
    });
  });

  describe('Database Schema', () => {
    it('should have all required tables', async () => {
      const tables = await prismaService.$queryRaw<Array<{ table_name: string }>>`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `;

      const tableNames = tables.map(t => t.table_name);
      
      // Check for all expected tables
      expect(tableNames).toContain('players');
      expect(tableNames).toContain('games');
      expect(tableNames).toContain('stamps');
      expect(tableNames).toContain('asset_schemas');
      expect(tableNames).toContain('rules');
      expect(tableNames).toContain('game_history');
      expect(tableNames).toContain('blockchain_events');
      expect(tableNames).toContain('system_config');
    });

    it('should have proper indexes', async () => {
      const indexes = await prismaService.$queryRaw<Array<{ indexname: string, tablename: string }>>`
        SELECT indexname, tablename 
        FROM pg_indexes 
        WHERE schemaname = 'public'
        ORDER BY tablename, indexname
      `;

      const indexNames = indexes.map(i => i.indexname);
      
      // Check for critical performance indexes
      expect(indexNames.some(name => name.includes('playerId'))).toBe(true);
      expect(indexNames.some(name => name.includes('gameId'))).toBe(true);
      expect(indexNames.some(name => name.includes('timestamp'))).toBe(true);
    });
  });

  describe('CRUD Operations', () => {
    let testPlayerId: string;
    let testGameId: string;

    beforeAll(async () => {
      // Create test data
      testPlayerId = 'test-player-' + Date.now();
      testGameId = 'test-game-' + Date.now();

      await prismaService.game.create({
        data: {
          gameId: testGameId,
          name: 'Test Game',
          contractAddress: 'cosmos1test...',
          metadata: { test: true },
        },
      });

      await prismaService.player.create({
        data: {
          id: testPlayerId,
          passportId: 'test-passport-' + Date.now(),
        },
      });
    });

    afterAll(async () => {
      // Cleanup test data
      await prismaService.stamp.deleteMany({
        where: { playerId: testPlayerId },
      });
      await prismaService.gameHistory.deleteMany({
        where: { playerId: testPlayerId },
      });
      await prismaService.player.delete({
        where: { id: testPlayerId },
      });
      await prismaService.game.delete({
        where: { gameId: testGameId },
      });
    });

    it('should create and retrieve stamps', async () => {
      const stampData = {
        playerId: testPlayerId,
        gameId: testGameId,
        achievementType: 'test_achievement',
        value: 'test_value',
        timestamp: new Date(),
      };

      const stamp = await prismaService.stamp.create({
        data: stampData,
      });

      expect(stamp).toBeDefined();
      expect(stamp.playerId).toBe(testPlayerId);
      expect(stamp.gameId).toBe(testGameId);

      const retrieved = await prismaService.stamp.findUnique({
        where: { id: stamp.id },
        include: { player: true, game: true },
      });

      expect(retrieved).toBeDefined();
      expect(retrieved?.player.id).toBe(testPlayerId);
      expect(retrieved?.game.gameId).toBe(testGameId);
    });

    it('should handle complex queries with relations', async () => {
      const playerWithStamps = await prismaService.player.findUnique({
        where: { id: testPlayerId },
        include: {
          stamps: {
            include: { game: true },
            orderBy: { timestamp: 'desc' },
          },
          gameHistory: true,
        },
      });

      expect(playerWithStamps).toBeDefined();
      expect(Array.isArray(playerWithStamps?.stamps)).toBe(true);
    });

    it('should handle pagination', async () => {
      // Create multiple stamps for pagination test
      const stamps = Array.from({ length: 5 }, (_, i) => ({
        playerId: testPlayerId,
        gameId: testGameId,
        achievementType: `test_achievement_${i}`,
        value: `test_value_${i}`,
        timestamp: new Date(Date.now() + i * 1000),
      }));

      await prismaService.stamp.createMany({
        data: stamps,
      });

      const page1 = await prismaService.stamp.findMany({
        where: { playerId: testPlayerId },
        take: 3,
        orderBy: { timestamp: 'asc' },
      });

      const page2 = await prismaService.stamp.findMany({
        where: { playerId: testPlayerId },
        take: 3,
        skip: 3,
        orderBy: { timestamp: 'asc' },
      });

      expect(page1).toHaveLength(3);
      expect(page2.length).toBeGreaterThan(0);
      expect(page1[0].id).not.toBe(page2[0]?.id);
    });
  });
});