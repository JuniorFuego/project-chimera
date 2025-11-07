import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { IndexerService } from '../services/indexer.service';
import { BlockchainClientService } from '../services/blockchain-client.service';
import { EventProcessorService } from '../services/event-processor.service';
import { EventQueueService, EVENT_QUEUE_NAME } from '../services/event-queue.service';
import { PrismaService } from '../../database/prisma.service';
import { StampAddedEvent, GameRegisteredEvent } from '../types';

describe('Indexer Integration Tests', () => {
  let indexerService: IndexerService;
  let eventProcessor: EventProcessorService;
  let eventQueue: EventQueueService;
  let prismaService: PrismaService;
  let blockchainClient: BlockchainClientService;

  const mockPrismaService = {
    blockchainEvent: {
      create: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
      findFirst: jest.fn(),
    },
    player: {
      upsert: jest.fn(),
    },
    game: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    stamp: {
      create: jest.fn(),
    },
    gameHistory: {
      upsert: jest.fn(),
    },
    systemConfig: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockBlockchainClient = {
    getLatestBlock: jest.fn(),
    getBlock: jest.fn(),
    queryContract: jest.fn(),
    getConnectionStatus: jest.fn(),
  };

  const mockQueue = {
    add: jest.fn(),
    addBulk: jest.fn(),
    clean: jest.fn(),
    getWaiting: jest.fn().mockResolvedValue([]),
    getActive: jest.fn().mockResolvedValue([]),
    getCompleted: jest.fn().mockResolvedValue([]),
    getFailed: jest.fn().mockResolvedValue([]),
    getDelayed: jest.fn().mockResolvedValue([]),
    pause: jest.fn(),
    resume: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        ScheduleModule.forRoot(),
        BullModule.forRoot({
          redis: {
            host: 'localhost',
            port: 6379,
          },
        }),
        BullModule.registerQueue({
          name: EVENT_QUEUE_NAME,
        }),
      ],
      providers: [
        {
          provide: 'INDEXER_CONFIG',
          useValue: {
            rpcEndpoint: 'http://localhost:26657',
            wsEndpoint: 'ws://localhost:26657/websocket',
            contracts: {
              chimeraId: 'cosmos1chimera_id',
              chimeraRegistry: 'cosmos1chimera_registry',
              cScriptEngine: 'cosmos1c_script_engine',
            },
            startBlock: 1n,
            batchSize: 10,
            syncInterval: 30000,
            enableRealTimeSync: false,
            enableHistoricalSync: false,
          },
        },
        {
          provide: BlockchainClientService,
          useValue: mockBlockchainClient,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        EventProcessorService,
        EventQueueService,
        IndexerService,
      ],
    })
    .overrideProvider(`BullQueue_${EVENT_QUEUE_NAME}`)
    .useValue(mockQueue)
    .compile();

    indexerService = module.get<IndexerService>(IndexerService);
    eventProcessor = module.get<EventProcessorService>(EventProcessorService);
    eventQueue = module.get<EventQueueService>(EventQueueService);
    prismaService = module.get<PrismaService>(PrismaService);
    blockchainClient = module.get<BlockchainClientService>(BlockchainClientService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('End-to-End Event Processing', () => {
    it('should process a complete stamp added workflow', async () => {
      // Setup: Create a game first
      const gameEvent: GameRegisteredEvent = {
        type: 'game_registered',
        game_id: 'test_game',
        contract_address: 'cosmos1game_contract',
        metadata: {
          name: 'Test Game',
          description: 'A test game for integration testing',
        },
        blockHeight: 100n,
        txHash: 'game_tx_hash',
      };

      // Setup: Create a stamp event
      const stampEvent: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1player123',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        metadata: 'Reached level 10',
        timestamp: 1234567890,
        blockHeight: 101n,
        txHash: 'stamp_tx_hash',
      };

      // Mock database responses
      mockPrismaService.game.findUnique.mockResolvedValue({
        id: '1',
        gameId: 'test_game',
        name: 'Test Game',
      });

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          player: { upsert: mockPrismaService.player.upsert },
          game: { findUnique: mockPrismaService.game.findUnique },
          stamp: { create: mockPrismaService.stamp.create },
          gameHistory: { upsert: mockPrismaService.gameHistory.upsert },
        });
      });

      // Process game registration first
      const gameResult = await eventProcessor.processEvent(gameEvent);
      expect(gameResult.success).toBe(true);

      // Process stamp addition
      const stampResult = await eventProcessor.processEvent(stampEvent);
      expect(stampResult.success).toBe(true);

      // Verify game was created
      expect(mockPrismaService.game.create).toHaveBeenCalledWith({
        data: {
          gameId: 'test_game',
          name: 'Test Game',
          contractAddress: 'cosmos1game_contract',
          metadata: gameEvent.metadata,
          active: true,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });

      // Verify stamp was created within transaction
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockPrismaService.stamp.create).toHaveBeenCalledWith({
        data: {
          playerId: 'cosmos1player123',
          gameId: 'test_game',
          achievementType: 'level_reached',
          value: '10',
          metadata: 'Reached level 10',
          timestamp: new Date(1234567890 * 1000),
          verified: true,
          blockHeight: 101n,
          txHash: 'stamp_tx_hash',
        },
      });

      // Verify player was created/updated
      expect(mockPrismaService.player.upsert).toHaveBeenCalledWith({
        where: { id: 'cosmos1player123' },
        update: { updatedAt: expect.any(Date) },
        create: {
          id: 'cosmos1player123',
          passportId: 'passport_cosmos1player123',
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });

      // Verify game history was updated
      expect(mockPrismaService.gameHistory.upsert).toHaveBeenCalledWith({
        where: {
          playerId_gameId: {
            playerId: 'cosmos1player123',
            gameId: 'test_game',
          },
        },
        update: {
          lastPlayed: new Date(1234567890 * 1000),
          totalStamps: { increment: 1 },
        },
        create: {
          playerId: 'cosmos1player123',
          gameId: 'test_game',
          firstPlayed: new Date(1234567890 * 1000),
          lastPlayed: new Date(1234567890 * 1000),
          totalStamps: 1,
        },
      });
    });

    it('should handle event processing failures with retry mechanism', async () => {
      const stampEvent: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1player123',
        game_id: 'nonexistent_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 101n,
        txHash: 'stamp_tx_hash',
      };

      // Mock game not found
      mockPrismaService.game.findUnique.mockResolvedValue(null);
      mockPrismaService.$transaction.mockRejectedValue(new Error('Game not found: nonexistent_game'));

      // Process event - should fail
      const result = await eventProcessor.processEvent(stampEvent);
      expect(result.success).toBe(false);
      expect(result.error).toBe('Game not found: nonexistent_game');

      // Verify raw event was still stored
      expect(mockPrismaService.blockchainEvent.create).toHaveBeenCalledWith({
        data: {
          eventType: 'stamp_added',
          blockHeight: 101n,
          txHash: 'stamp_tx_hash',
          eventData: stampEvent,
          processed: false,
        },
      });

      // Verify event was not marked as processed
      expect(mockPrismaService.blockchainEvent.updateMany).not.toHaveBeenCalled();
    });

    it('should handle batch event processing', async () => {
      const events: StampAddedEvent[] = [
        {
          type: 'stamp_added',
          player: 'cosmos1player1',
          game_id: 'test_game',
          achievement_type: 'level_reached',
          value: '5',
          timestamp: 1234567890,
          blockHeight: 100n,
          txHash: 'tx_1',
        },
        {
          type: 'stamp_added',
          player: 'cosmos1player2',
          game_id: 'test_game',
          achievement_type: 'boss_defeated',
          value: 'goblin_king',
          timestamp: 1234567891,
          blockHeight: 101n,
          txHash: 'tx_2',
        },
      ];

      await eventQueue.addEventBatch(events);

      expect(mockQueue.addBulk).toHaveBeenCalledWith([
        {
          name: 'process-event',
          data: {
            event: events[0],
            retryCount: 0,
            maxRetries: 3,
            createdAt: expect.any(Date),
          },
          opts: {
            priority: 0,
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
          },
        },
        {
          name: 'process-event',
          data: {
            event: events[1],
            retryCount: 0,
            maxRetries: 3,
            createdAt: expect.any(Date),
          },
          opts: {
            priority: -1,
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
          },
        },
      ]);
    });
  });

  describe('Indexer Status and Management', () => {
    it('should return comprehensive indexer status', async () => {
      // Mock blockchain client status
      mockBlockchainClient.getConnectionStatus.mockReturnValue(true);

      // Mock processing stats
      mockPrismaService.blockchainEvent.count
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(95);
      
      mockPrismaService.blockchainEvent.groupBy.mockResolvedValue([
        { eventType: 'stamp_added', _count: { eventType: 60 } },
        { eventType: 'game_registered', _count: { eventType: 40 } },
      ]);

      const status = await indexerService.getIndexerStatus();

      expect(status).toEqual({
        isRunning: expect.any(Boolean),
        isSyncing: expect.any(Boolean),
        lastSyncedBlock: expect.any(String),
        queueStats: {
          waiting: 0,
          active: 0,
          completed: 0,
          failed: 0,
          delayed: 0,
        },
        processingStats: {
          totalEvents: 100,
          processedEvents: 95,
          failedEvents: 5,
          eventsByType: {
            stamp_added: 60,
            game_registered: 40,
          },
        },
        blockchainConnection: true,
      });
    });

    it('should handle indexer pause and resume', async () => {
      await indexerService.pauseIndexer();
      expect(mockQueue.pause).toHaveBeenCalled();

      await indexerService.resumeIndexer();
      expect(mockQueue.resume).toHaveBeenCalled();
    });
  });

  describe('Error Recovery', () => {
    it('should reprocess failed events', async () => {
      const failedEvents = [
        {
          id: '1',
          eventType: 'stamp_added',
          blockHeight: 100n,
          txHash: 'tx1',
          eventData: {
            type: 'stamp_added',
            player: 'cosmos1test',
            game_id: 'test_game',
            achievement_type: 'level_reached',
            value: '10',
            timestamp: 1234567890,
            blockHeight: 100n,
            txHash: 'tx1',
          },
          processed: false,
        },
      ];

      mockPrismaService.blockchainEvent.findMany.mockResolvedValue(failedEvents);
      mockPrismaService.game.findUnique.mockResolvedValue({ id: '1', gameId: 'test_game' });
      mockPrismaService.$transaction.mockImplementation(async (callback) => callback(mockPrismaService));
      mockQueue.getFailed.mockResolvedValue([]);

      const retriedCount = await indexerService.reprocessFailedEvents();

      expect(retriedCount).toBe(1);
      expect(mockPrismaService.blockchainEvent.findMany).toHaveBeenCalledWith({
        where: { processed: false },
        take: 100,
        orderBy: { blockHeight: 'asc' },
      });
    });
  });
});