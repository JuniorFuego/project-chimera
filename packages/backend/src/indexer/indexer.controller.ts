import { Controller, Get, Post, Put, Delete, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { IndexerService } from './services/indexer.service';
import { EventProcessorService } from './services/event-processor.service';
import { EventQueueService } from './services/event-queue.service';

@Controller('indexer')
export class IndexerController {
  constructor(
    private readonly indexerService: IndexerService,
    private readonly eventProcessor: EventProcessorService,
    private readonly eventQueue: EventQueueService,
  ) {}

  @Get('status')
  async getStatus() {
    return this.indexerService.getIndexerStatus();
  }

  @Get('stats')
  async getStats() {
    const [processingStats, queueStats] = await Promise.all([
      this.eventProcessor.getProcessingStats(),
      this.eventQueue.getQueueStats(),
    ]);

    return {
      processing: processingStats,
      queue: queueStats,
    };
  }

  @Post('pause')
  @HttpCode(HttpStatus.OK)
  async pauseIndexer() {
    await this.indexerService.pauseIndexer();
    return { message: 'Indexer paused successfully' };
  }

  @Post('resume')
  @HttpCode(HttpStatus.OK)
  async resumeIndexer() {
    await this.indexerService.resumeIndexer();
    return { message: 'Indexer resumed successfully' };
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  async forceSync() {
    await this.indexerService.forceSync();
    return { message: 'Force sync initiated' };
  }

  @Post('retry-failed')
  @HttpCode(HttpStatus.OK)
  async retryFailedEvents() {
    const retriedCount = await this.indexerService.reprocessFailedEvents();
    return { 
      message: 'Failed events retry initiated',
      retriedCount,
    };
  }

  @Put('reset')
  @HttpCode(HttpStatus.OK)
  async resetIndexer(@Query('fromBlock') fromBlock?: string) {
    const startBlock = fromBlock ? BigInt(fromBlock) : undefined;
    await this.indexerService.resetIndexer(startBlock);
    return { 
      message: 'Indexer reset successfully',
      fromBlock: startBlock?.toString(),
    };
  }

  @Delete('queue')
  @HttpCode(HttpStatus.OK)
  async clearQueue() {
    await this.eventQueue.clearQueue();
    return { message: 'Queue cleared successfully' };
  }

  @Get('health')
  async getHealth() {
    const status = await this.indexerService.getIndexerStatus();
    
    const isHealthy = status.isRunning && status.blockchainConnection;
    
    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      details: {
        indexerRunning: status.isRunning,
        blockchainConnected: status.blockchainConnection,
        lastSyncedBlock: status.lastSyncedBlock,
        queueHealth: {
          waiting: status.queueStats.waiting,
          active: status.queueStats.active,
          failed: status.queueStats.failed,
        },
      },
    };
  }
}