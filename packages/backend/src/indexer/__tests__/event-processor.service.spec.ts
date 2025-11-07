import { Test, TestingModule } from '@nestjs/testing';
import { EventProcessorService } from '../services/event-processor.service';
import { PrismaService } from '../../database/prisma.service';
import { 
  StampAddedEvent, 
  GameRegisteredEvent, 
  AssetSchemaRegisteredEvent, 
  RuleCreatedEvent 
} from '../types';

describe('EventProcessorService', () => {
  let service: EventProcessorService;
  let prismaService: PrismaService;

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
      findUnique: jest.fn(),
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
    assetSchema: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    rule: {
      create: jest.fn(),
    },
    systemConfig: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventProcessorService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<EventProcessorService>(EventProcessorService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('processEvent', () => {
    it('should process stamp added event successfully', async () => {
      const stampEvent: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test123',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        metadata: 'Test achievement',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx_hash',
      };

      // Mock transaction
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          player: {
            upsert: mockPrismaService.player.upsert,
          },
          game: {
            findUnique: mockPrismaService.game.findUnique,
          },
          stamp: {
            create: mockPrismaService.stamp.create,
          },
          gameHistory: {
            upsert: mockPrismaService.gameHistory.upsert,
          },
        });
      });

      mockPrismaService.game.findUnique.mockResolvedValue({
        id: '1',
        gameId: 'test_game',
        name: 'Test Game',
      });

      const result = await service.processEvent(stampEvent);

      expect(result.success).toBe(true);
      expect(mockPrismaService.blockchainEvent.create).toHaveBeenCalledWith({
        data: {
          eventType: 'stamp_added',
          blockHeight: 100n,
          txHash: 'test_tx_hash',
          eventData: stampEvent,
          processed: false,
        },
      });
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should process game registered event successfully', async () => {
      const gameEvent: GameRegisteredEvent = {
        type: 'game_registered',
        game_id: 'new_game',
        contract_address: 'cosmos1contract123',
        metadata: {
          name: 'New Game',
          description: 'A test game',
        },
        blockHeight: 101n,
        txHash: 'test_tx_hash_2',
      };

      const result = await service.processEvent(gameEvent);

      expect(result.success).toBe(true);
      expect(mockPrismaService.game.create).toHaveBeenCalledWith({
        data: {
          gameId: 'new_game',
          name: 'New Game',
          contractAddress: 'cosmos1contract123',
          metadata: gameEvent.metadata,
          active: true,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should process asset schema registered event successfully', async () => {
      const schemaEvent: AssetSchemaRegisteredEvent = {
        type: 'asset_schema_registered',
        game_id: 'test_game',
        asset_type: 'weapon',
        schema: {
          traits: [
            {
              name: 'damage',
              trait_type: 'number',
              description: 'Weapon damage',
            },
          ],
          rarity_levels: ['common', 'rare', 'epic'],
          categories: ['melee', 'ranged'],
        },
        blockHeight: 102n,
        txHash: 'test_tx_hash_3',
      };

      mockPrismaService.game.findUnique.mockResolvedValue({
        id: '1',
        gameId: 'test_game',
      });

      mockPrismaService.assetSchema.findFirst.mockResolvedValue(null);

      const result = await service.processEvent(schemaEvent);

      expect(result.success).toBe(true);
      expect(mockPrismaService.assetSchema.create).toHaveBeenCalledWith({
        data: {
          gameId: 'test_game',
          assetType: 'weapon',
          schema: schemaEvent.schema,
          rarityLevels: schemaEvent.schema.rarity_levels,
          categories: schemaEvent.schema.categories,
          version: 1,
          active: true,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should process rule created event successfully', async () => {
      const ruleEvent: RuleCreatedEvent = {
        type: 'rule_created',
        rule_id: 'test_rule_1',
        game_id: 'test_game',
        conditions: [
          {
            condition_type: 'achievement',
            target: 'level_reached',
            operator: 'greater_than',
            value: '5',
          },
        ],
        description: 'Test rule for level requirement',
        blockHeight: 103n,
        txHash: 'test_tx_hash_4',
      };

      mockPrismaService.game.findUnique.mockResolvedValue({
        id: '1',
        gameId: 'test_game',
      });

      const result = await service.processEvent(ruleEvent);

      expect(result.success).toBe(true);
      expect(mockPrismaService.rule.create).toHaveBeenCalledWith({
        data: {
          ruleId: 'test_rule_1',
          gameId: 'test_game',
          name: 'test_rule_1',
          description: 'Test rule for level requirement',
          conditions: ruleEvent.conditions,
          active: true,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should handle processing errors gracefully', async () => {
      const stampEvent: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test123',
        game_id: 'nonexistent_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx_hash',
      };

      mockPrismaService.$transaction.mockRejectedValue(new Error('Game not found'));

      const result = await service.processEvent(stampEvent);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Game not found');
    });

    it('should handle unknown event types', async () => {
      const unknownEvent = {
        type: 'unknown_event',
        blockHeight: 100n,
        txHash: 'test_tx_hash',
      } as any;

      const result = await service.processEvent(unknownEvent);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown event type: unknown_event');
    });
  });

  describe('reprocessFailedEvents', () => {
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

      const processedCount = await service.reprocessFailedEvents(100);

      expect(processedCount).toBe(1);
      expect(mockPrismaService.blockchainEvent.findMany).toHaveBeenCalledWith({
        where: { processed: false },
        take: 100,
        orderBy: { blockHeight: 'asc' },
      });
    });
  });

  describe('getProcessingStats', () => {
    it('should return processing statistics', async () => {
      mockPrismaService.blockchainEvent.count
        .mockResolvedValueOnce(100) // total events
        .mockResolvedValueOnce(90); // processed events

      mockPrismaService.blockchainEvent.groupBy.mockResolvedValue([
        { eventType: 'stamp_added', _count: { eventType: 50 } },
        { eventType: 'game_registered', _count: { eventType: 30 } },
        { eventType: 'rule_created', _count: { eventType: 20 } },
      ]);

      const stats = await service.getProcessingStats();

      expect(stats).toEqual({
        totalEvents: 100,
        processedEvents: 90,
        failedEvents: 10,
        eventsByType: {
          stamp_added: 50,
          game_registered: 30,
          rule_created: 20,
        },
      });
    });
  });

  describe('getLatestProcessedBlock', () => {
    it('should return latest processed block height', async () => {
      mockPrismaService.blockchainEvent.findFirst.mockResolvedValue({
        blockHeight: 150n,
      });

      const latestBlock = await service.getLatestProcessedBlock();

      expect(latestBlock).toBe(150n);
      expect(mockPrismaService.blockchainEvent.findFirst).toHaveBeenCalledWith({
        where: { processed: true },
        orderBy: { blockHeight: 'desc' },
        select: { blockHeight: true },
      });
    });

    it('should return null if no processed events exist', async () => {
      mockPrismaService.blockchainEvent.findFirst.mockResolvedValue(null);

      const latestBlock = await service.getLatestProcessedBlock();

      expect(latestBlock).toBeNull();
    });
  });
});