import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue, Process, Processor } from '@nestjs/bull';
import { Queue, Job } from 'bull';
import { ChimeraBlockchainEvent, EventProcessingJob, EventProcessingResult } from '../types';
import { EventProcessorService } from './event-processor.service';

export const EVENT_QUEUE_NAME = 'chimera-events';

@Injectable()
@Processor(EVENT_QUEUE_NAME)
export class EventQueueService implements OnModuleInit {
  private readonly logger = new Logger(EventQueueService.name);

  constructor(
    @InjectQueue(EVENT_QUEUE_NAME) private readonly eventQueue: Queue,
    private readonly eventProcessor: EventProcessorService,
  ) {}

  async onModuleInit() {
    // Configure queue settings
    await this.eventQueue.clean(0, 'completed');
    await this.eventQueue.clean(0, 'failed');
    
    this.logger.log('Event queue service initialized');
  }

  async addEvent(event: ChimeraBlockchainEvent, priority = 0): Promise<void> {
    const jobData: EventProcessingJob = {
      event,
      retryCount: 0,
      maxRetries: 3,
      createdAt: new Date(),
    };

    await this.eventQueue.add('process-event', jobData, {
      priority,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000, // Start with 2 seconds
      },
      removeOnComplete: 100, // Keep last 100 completed jobs
      removeOnFail: 50, // Keep last 50 failed jobs
    });

    this.logger.debug(`Added event to queue: ${event.type} (block: ${event.blockHeight})`);
  }

  @Process('process-event')
  async processEvent(job: Job<EventProcessingJob>): Promise<EventProcessingResult> {
    const { event, retryCount } = job.data;
    
    this.logger.debug(`Processing event job: ${event.type} (attempt: ${job.attemptsMade + 1})`);

    try {
      const result = await this.eventProcessor.processEvent(event);
      
      if (result.success) {
        this.logger.debug(`Successfully processed event: ${event.type}`);
        return result;
      } else {
        // If processing failed, throw error to trigger retry
        throw new Error(result.error || 'Event processing failed');
      }
    } catch (error) {
      this.logger.error(`Event processing failed (attempt ${job.attemptsMade + 1}):`, error);
      
      // Update retry count in job data
      job.data.retryCount = job.attemptsMade;
      
      // If this is the last attempt, log final failure
      if (job.attemptsMade >= job.opts.attempts) {
        this.logger.error(`Event processing permanently failed after ${job.attemptsMade} attempts: ${event.type}`);
        await this.handlePermanentFailure(event, error);
      }
      
      throw error; // Re-throw to let Bull handle retry logic
    }
  }

  private async handlePermanentFailure(event: ChimeraBlockchainEvent, error: Error): Promise<void> {
    // Log to a dead letter queue or alert system
    this.logger.error(`PERMANENT FAILURE - Event: ${event.type}, Block: ${event.blockHeight}, Error: ${error.message}`);
    
    // In a production system, you might want to:
    // 1. Send alerts to monitoring systems
    // 2. Store in a dead letter queue for manual review
    // 3. Update system health metrics
  }

  // Batch processing for catching up with missed events
  async addEventBatch(events: ChimeraBlockchainEvent[]): Promise<void> {
    const jobs = events.map((event, index) => ({
      name: 'process-event',
      data: {
        event,
        retryCount: 0,
        maxRetries: 3,
        createdAt: new Date(),
      } as EventProcessingJob,
      opts: {
        priority: -index, // Process in order (higher priority = lower number)
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }));

    await this.eventQueue.addBulk(jobs);
    this.logger.log(`Added batch of ${events.length} events to queue`);
  }

  // Queue management methods
  async getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  }> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.eventQueue.getWaiting(),
      this.eventQueue.getActive(),
      this.eventQueue.getCompleted(),
      this.eventQueue.getFailed(),
      this.eventQueue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  async pauseQueue(): Promise<void> {
    await this.eventQueue.pause();
    this.logger.log('Event queue paused');
  }

  async resumeQueue(): Promise<void> {
    await this.eventQueue.resume();
    this.logger.log('Event queue resumed');
  }

  async clearQueue(): Promise<void> {
    await this.eventQueue.clean(0, 'waiting' as any);
    await this.eventQueue.clean(0, 'active' as any);
    await this.eventQueue.clean(0, 'completed' as any);
    await this.eventQueue.clean(0, 'failed' as any);
    this.logger.log('Event queue cleared');
  }

  async retryFailedJobs(): Promise<number> {
    const failedJobs = await this.eventQueue.getFailed();
    let retriedCount = 0;

    for (const job of failedJobs) {
      try {
        await job.retry();
        retriedCount++;
      } catch (error) {
        this.logger.error(`Failed to retry job ${job.id}:`, error);
      }
    }

    this.logger.log(`Retried ${retriedCount} failed jobs`);
    return retriedCount;
  }

  // Priority processing for critical events
  async addHighPriorityEvent(event: ChimeraBlockchainEvent): Promise<void> {
    await this.addEvent(event, 10); // High priority
  }

  async addLowPriorityEvent(event: ChimeraBlockchainEvent): Promise<void> {
    await this.addEvent(event, -10); // Low priority
  }
}