import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { EventQueueService, EVENT_QUEUE_NAME } from '../services/event-queue.service';
import { EventProcessorService } from '../services/event-processor.service';
import { StampAddedEvent } from '../types';

describe('EventQueueService', () => {
  let service: EventQueueService;
  let mockQueue: any;
  let mockEventProcessor: any;

  const mockQueueMethods = {
    add: jest.fn(),
    addBulk: jest.fn(),
    clean: jest.fn(),
    getWaiting: jest.fn(),
    getActive: jest.fn(),
    getCompleted: jest.fn(),
    getFailed: jest.fn(),
    getDelayed: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
  };

  const mockEventProcessorMethods = {
    processEvent: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventQueueService,
        {
          provide: getQueueToken(EVENT_QUEUE_NAME),
          useValue: mockQueueMethods,
        },
        {
          provide: EventProcessorService,
          useValue: mockEventProcessorMethods,
        },
      ],
    }).compile();

    service = module.get<EventQueueService>(EventQueueService);
    mockQueue = module.get(getQueueToken(EVENT_QUEUE_NAME));
    mockEventProcessor = module.get<EventProcessorService>(EventProcessorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('addEvent', () => {
    it('should add event to queue with default priority', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      await service.addEvent(event);

      expect(mockQueue.add).toHaveBeenCalledWith('process-event', {
        event,
        retryCount: 0,
        maxRetries: 3,
        createdAt: expect.any(Date),
      }, {
        priority: 0,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      });
    });

    it('should add event with custom priority', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      await service.addEvent(event, 5);

      expect(mockQueue.add).toHaveBeenCalledWith('process-event', expect.any(Object), 
        expect.objectContaining({ priority: 5 })
      );
    });
  });

  describe('addEventBatch', () => {
    it('should add multiple events to queue in batch', async () => {
      const events: StampAddedEvent[] = [
        {
          type: 'stamp_added',
          player: 'cosmos1test1',
          game_id: 'test_game',
          achievement_type: 'level_reached',
          value: '10',
          timestamp: 1234567890,
          blockHeight: 100n,
          txHash: 'test_tx_1',
        },
        {
          type: 'stamp_added',
          player: 'cosmos1test2',
          game_id: 'test_game',
          achievement_type: 'boss_defeated',
          value: 'dragon',
          timestamp: 1234567891,
          blockHeight: 101n,
          txHash: 'test_tx_2',
        },
      ];

      await service.addEventBatch(events);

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
            priority: -0,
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

  describe('processEvent', () => {
    it('should process event successfully', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      const jobData = {
        event,
        retryCount: 0,
        maxRetries: 3,
        createdAt: new Date(),
      };

      const mockJob = {
        data: jobData,
        attemptsMade: 0,
        opts: { attempts: 3 },
      };

      mockEventProcessor.processEvent.mockResolvedValue({ success: true });

      const result = await service.processEvent(mockJob as any);

      expect(result.success).toBe(true);
      expect(mockEventProcessor.processEvent).toHaveBeenCalledWith(event);
    });

    it('should handle processing failure and throw error for retry', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      const jobData = {
        event,
        retryCount: 0,
        maxRetries: 3,
        createdAt: new Date(),
      };

      const mockJob = {
        data: jobData,
        attemptsMade: 1,
        opts: { attempts: 3 },
      };

      mockEventProcessor.processEvent.mockResolvedValue({ 
        success: false, 
        error: 'Processing failed' 
      });

      await expect(service.processEvent(mockJob as any)).rejects.toThrow('Processing failed');
      expect(mockJob.data.retryCount).toBe(1);
    });

    it('should handle permanent failure on last attempt', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      const jobData = {
        event,
        retryCount: 2,
        maxRetries: 3,
        createdAt: new Date(),
      };

      const mockJob = {
        data: jobData,
        attemptsMade: 3,
        opts: { attempts: 3 },
      };

      const processingError = new Error('Final processing failure');
      mockEventProcessor.processEvent.mockRejectedValue(processingError);

      await expect(service.processEvent(mockJob as any)).rejects.toThrow('Final processing failure');
      expect(mockJob.data.retryCount).toBe(3);
    });
  });

  describe('getQueueStats', () => {
    it('should return queue statistics', async () => {
      mockQueue.getWaiting.mockResolvedValue([1, 2, 3]);
      mockQueue.getActive.mockResolvedValue([1]);
      mockQueue.getCompleted.mockResolvedValue([1, 2, 3, 4, 5]);
      mockQueue.getFailed.mockResolvedValue([1, 2]);
      mockQueue.getDelayed.mockResolvedValue([]);

      const stats = await service.getQueueStats();

      expect(stats).toEqual({
        waiting: 3,
        active: 1,
        completed: 5,
        failed: 2,
        delayed: 0,
      });
    });
  });

  describe('queue management', () => {
    it('should pause queue', async () => {
      await service.pauseQueue();
      expect(mockQueue.pause).toHaveBeenCalled();
    });

    it('should resume queue', async () => {
      await service.resumeQueue();
      expect(mockQueue.resume).toHaveBeenCalled();
    });

    it('should clear queue', async () => {
      await service.clearQueue();
      expect(mockQueue.clean).toHaveBeenCalledTimes(4);
      expect(mockQueue.clean).toHaveBeenCalledWith(0, 'waiting');
      expect(mockQueue.clean).toHaveBeenCalledWith(0, 'active');
      expect(mockQueue.clean).toHaveBeenCalledWith(0, 'completed');
      expect(mockQueue.clean).toHaveBeenCalledWith(0, 'failed');
    });
  });

  describe('priority methods', () => {
    it('should add high priority event', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      await service.addHighPriorityEvent(event);

      expect(mockQueue.add).toHaveBeenCalledWith('process-event', expect.any(Object), 
        expect.objectContaining({ priority: 10 })
      );
    });

    it('should add low priority event', async () => {
      const event: StampAddedEvent = {
        type: 'stamp_added',
        player: 'cosmos1test',
        game_id: 'test_game',
        achievement_type: 'level_reached',
        value: '10',
        timestamp: 1234567890,
        blockHeight: 100n,
        txHash: 'test_tx',
      };

      await service.addLowPriorityEvent(event);

      expect(mockQueue.add).toHaveBeenCalledWith('process-event', expect.any(Object), 
        expect.objectContaining({ priority: -10 })
      );
    });
  });
});