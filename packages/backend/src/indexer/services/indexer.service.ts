import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BlockchainClientService, BlockchainClientConfig } from './blockchain-client.service';
import { EventQueueService } from './event-queue.service';
import { EventProcessorService } from './event-processor.service';
import { PrismaService } from '../../database/prisma.service';
import { ChimeraBlockchainEvent } from '../types';

export interface IndexerConfig extends BlockchainClientConfig {
  batchSize: number;
  syncInterval: number; // milliseconds
  enableRealTimeSync: boolean;
  enableHistoricalSync: boolean;
}

@Injectable()
export class IndexerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IndexerService.name);
  private isRunning = false;
  private isSyncing = false;
  private lastSyncedBlock: bigint = 0n;

  constructor(
    @Inject('INDEXER_CONFIG') private readonly config: IndexerConfig,
    private readonly blockchainClient: BlockchainClientService,
    private readonly eventQueue: EventQueueService,
    private readonly eventProcessor: EventProcessorService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    this.logger.log('Initializing Chimera Indexer Service...');
    
    // Get last synced block from database
    await this.initializeLastSyncedBlock();
    
    // Start real-time sync if enabled
    if (this.config.enableRealTimeSync) {
      await this.startRealTimeSync();
    }
    
    // Start historical sync if enabled
    if (this.config.enableHistoricalSync) {
      await this.startHistoricalSync();
    }
    
    this.isRunning = true;
    this.logger.log('Chimera Indexer Service initialized successfully');
  }

  async onModuleDestroy() {
    this.logger.log('Shutting down Chimera Indexer Service...');
    this.isRunning = false;
    // Cleanup will be handled by individual services
  }

  private async initializeLastSyncedBlock(): Promise<void> {
    // Get the last processed block from database
    const lastProcessedBlock = await this.eventProcessor.getLatestProcessedBlock();
    
    if (lastProcessedBlock) {
      this.lastSyncedBlock = lastProcessedBlock;
      this.logger.log(`Resuming from block: ${this.lastSyncedBlock}`);
    } else if (this.config.startBlock) {
      this.lastSyncedBlock = this.config.startBlock;
      this.logger.log(`Starting from configured block: ${this.lastSyncedBlock}`);
    } else {
      // Start from current block if no history
      const latestBlock = await this.blockchainClient.getLatestBlock();
      this.lastSyncedBlock = BigInt(latestBlock.block.header.height);
      this.logger.log(`Starting from current block: ${this.lastSyncedBlock}`);
    }
  }

  private async startRealTimeSync(): Promise<void> {
    this.logger.log('Starting real-time blockchain sync...');
    
    // In a real implementation, this would set up WebSocket listeners
    // For now, we'll use the blockchain client's event handling
    // The blockchain client will emit events that we can listen to
  }

  private async startHistoricalSync(): Promise<void> {
    this.logger.log('Starting historical blockchain sync...');
    
    // This will be handled by the scheduled sync job
    await this.syncHistoricalBlocks();
  }

  @Cron(CronExpression.EVERY_30_SECONDS)
  async scheduledSync(): Promise<void> {
    if (!this.isRunning || this.isSyncing) {
      return;
    }

    try {
      await this.syncToLatestBlock();
    } catch (error) {
      this.logger.error('Scheduled sync failed:', error);
    }
  }

  private async syncToLatestBlock(): Promise<void> {
    this.isSyncing = true;
    
    try {
      const latestBlock = await this.blockchainClient.getLatestBlock();
      const latestBlockHeight = BigInt(latestBlock.block.header.height);
      
      if (latestBlockHeight <= this.lastSyncedBlock) {
        // Already up to date
        return;
      }
      
      const blocksToSync = latestBlockHeight - this.lastSyncedBlock;
      this.logger.log(`Syncing ${blocksToSync} blocks (${this.lastSyncedBlock + 1n} to ${latestBlockHeight})`);
      
      // Process blocks in batches
      const batchSize = BigInt(this.config.batchSize);
      let currentBlock = this.lastSyncedBlock + 1n;
      
      while (currentBlock <= latestBlockHeight) {
        const endBlock = currentBlock + batchSize - 1n;
        const actualEndBlock = endBlock > latestBlockHeight ? latestBlockHeight : endBlock;
        
        await this.syncBlockRange(currentBlock, actualEndBlock);
        
        currentBlock = actualEndBlock + 1n;
        this.lastSyncedBlock = actualEndBlock;
        
        // Update system config with last synced block
        await this.updateLastSyncedBlock(actualEndBlock);
      }
      
      this.logger.log(`Sync completed. Current block: ${this.lastSyncedBlock}`);
      
    } finally {
      this.isSyncing = false;
    }
  }

  private async syncBlockRange(startBlock: bigint, endBlock: bigint): Promise<void> {
    const events: ChimeraBlockchainEvent[] = [];
    
    for (let blockHeight = startBlock; blockHeight <= endBlock; blockHeight++) {
      try {
        const blockEvents = await this.getEventsFromBlock(blockHeight);
        events.push(...blockEvents);
      } catch (error) {
        this.logger.error(`Error processing block ${blockHeight}:`, error);
        // Continue with next block rather than failing entire batch
      }
    }
    
    if (events.length > 0) {
      await this.eventQueue.addEventBatch(events);
      this.logger.debug(`Added ${events.length} events from blocks ${startBlock}-${endBlock}`);
    }
  }

  private async getEventsFromBlock(blockHeight: bigint): Promise<ChimeraBlockchainEvent[]> {
    // This is a simplified version - in reality, you'd parse the block data
    // For now, return empty array as the real-time sync handles new events
    return [];
  }

  private async syncHistoricalBlocks(): Promise<void> {
    // This method handles initial historical sync when starting the indexer
    // It's similar to syncToLatestBlock but may have different batch sizes
    // and error handling strategies for historical data
    
    this.logger.log('Starting historical sync...');
    await this.syncToLatestBlock();
  }

  private async updateLastSyncedBlock(blockHeight: bigint): Promise<void> {
    await this.prisma.systemConfig.upsert({
      where: { key: 'last_synced_block' },
      update: { 
        value: blockHeight.toString(),
        updatedAt: new Date(),
      },
      create: {
        key: 'last_synced_block',
        value: blockHeight.toString(),
      },
    });
  }

  // Public API methods for monitoring and control

  async getIndexerStatus(): Promise<{
    isRunning: boolean;
    isSyncing: boolean;
    lastSyncedBlock: string;
    queueStats: any;
    processingStats: any;
    blockchainConnection: boolean;
  }> {
    const [queueStats, processingStats] = await Promise.all([
      this.eventQueue.getQueueStats(),
      this.eventProcessor.getProcessingStats(),
    ]);

    return {
      isRunning: this.isRunning,
      isSyncing: this.isSyncing,
      lastSyncedBlock: this.lastSyncedBlock.toString(),
      queueStats,
      processingStats,
      blockchainConnection: this.blockchainClient.getConnectionStatus(),
    };
  }

  async pauseIndexer(): Promise<void> {
    this.logger.log('Pausing indexer...');
    this.isRunning = false;
    await this.eventQueue.pauseQueue();
  }

  async resumeIndexer(): Promise<void> {
    this.logger.log('Resuming indexer...');
    this.isRunning = true;
    await this.eventQueue.resumeQueue();
  }

  async forceSync(): Promise<void> {
    this.logger.log('Force sync requested...');
    await this.syncToLatestBlock();
  }

  async reprocessFailedEvents(): Promise<number> {
    this.logger.log('Reprocessing failed events...');
    const [queueRetries, processorRetries] = await Promise.all([
      this.eventQueue.retryFailedJobs(),
      this.eventProcessor.reprocessFailedEvents(),
    ]);
    
    const totalRetries = queueRetries + processorRetries;
    this.logger.log(`Reprocessed ${totalRetries} failed events`);
    return totalRetries;
  }

  async resetIndexer(fromBlock?: bigint): Promise<void> {
    this.logger.warn('Resetting indexer...');
    
    // Pause operations
    await this.pauseIndexer();
    
    // Clear queue
    await this.eventQueue.clearQueue();
    
    // Reset last synced block
    if (fromBlock) {
      this.lastSyncedBlock = fromBlock;
      await this.updateLastSyncedBlock(fromBlock);
    }
    
    // Resume operations
    await this.resumeIndexer();
    
    this.logger.log(`Indexer reset. Starting from block: ${this.lastSyncedBlock}`);
  }
}