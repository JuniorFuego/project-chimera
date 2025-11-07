import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { 
  ChimeraBlockchainEvent, 
  StampAddedEvent, 
  GameRegisteredEvent, 
  AssetSchemaRegisteredEvent, 
  RuleCreatedEvent,
  EventProcessingResult 
} from '../types';

@Injectable()
export class EventProcessorService {
  private readonly logger = new Logger(EventProcessorService.name);

  constructor(private readonly prisma: PrismaService) {}

  async processEvent(event: ChimeraBlockchainEvent): Promise<EventProcessingResult> {
    try {
      this.logger.debug(`Processing event: ${event.type} at block ${event.blockHeight}`);

      // Store raw event first
      await this.storeRawEvent(event);

      // Process based on event type
      switch (event.type) {
        case 'stamp_added':
          await this.processStampAddedEvent(event as StampAddedEvent);
          break;
        case 'game_registered':
          await this.processGameRegisteredEvent(event as GameRegisteredEvent);
          break;
        case 'asset_schema_registered':
          await this.processAssetSchemaRegisteredEvent(event as AssetSchemaRegisteredEvent);
          break;
        case 'rule_created':
          await this.processRuleCreatedEvent(event as RuleCreatedEvent);
          break;
        default:
          this.logger.warn(`Unknown event type: ${(event as any).type}`);
          return { success: false, error: `Unknown event type: ${(event as any).type}` };
      }

      // Mark raw event as processed
      await this.markEventProcessed(event);

      this.logger.debug(`Successfully processed event: ${event.type}`);
      return { success: true };

    } catch (error) {
      this.logger.error(`Error processing event ${event.type}:`, error);
      return { success: false, error: error.message };
    }
  }

  private async storeRawEvent(event: ChimeraBlockchainEvent): Promise<void> {
    await this.prisma.blockchainEvent.create({
      data: {
        eventType: event.type,
        blockHeight: event.blockHeight,
        txHash: event.txHash,
        eventData: event as any,
        processed: false,
      },
    });
  }

  private async markEventProcessed(event: ChimeraBlockchainEvent): Promise<void> {
    await this.prisma.blockchainEvent.updateMany({
      where: {
        txHash: event.txHash,
        eventType: event.type,
        blockHeight: event.blockHeight,
      },
      data: {
        processed: true,
        processedAt: new Date(),
      },
    });
  }

  private async processStampAddedEvent(event: StampAddedEvent): Promise<void> {
    const { player, game_id, achievement_type, value, metadata, timestamp } = event;

    // Start transaction to ensure data consistency
    await this.prisma.$transaction(async (tx) => {
      // Ensure player exists
      await tx.player.upsert({
        where: { id: player },
        update: { updatedAt: new Date() },
        create: {
          id: player,
          passportId: `passport_${player}`, // In real implementation, get from contract
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Ensure game exists (should exist from registration, but safety check)
      const game = await tx.game.findUnique({
        where: { gameId: game_id },
      });

      if (!game) {
        throw new Error(`Game not found: ${game_id}`);
      }

      // Create stamp
      await tx.stamp.create({
        data: {
          playerId: player,
          gameId: game_id,
          achievementType: achievement_type,
          value,
          metadata,
          timestamp: new Date(timestamp * 1000),
          verified: true,
          blockHeight: event.blockHeight,
          txHash: event.txHash,
        },
      });

      // Update or create game history
      await tx.gameHistory.upsert({
        where: {
          playerId_gameId: {
            playerId: player,
            gameId: game_id,
          },
        },
        update: {
          lastPlayed: new Date(timestamp * 1000),
          totalStamps: {
            increment: 1,
          },
        },
        create: {
          playerId: player,
          gameId: game_id,
          firstPlayed: new Date(timestamp * 1000),
          lastPlayed: new Date(timestamp * 1000),
          totalStamps: 1,
        },
      });
    });

    this.logger.log(`Added stamp for player ${player} in game ${game_id}: ${achievement_type}=${value}`);
  }

  private async processGameRegisteredEvent(event: GameRegisteredEvent): Promise<void> {
    const { game_id, contract_address, metadata } = event;

    await this.prisma.game.create({
      data: {
        gameId: game_id,
        name: metadata.name || game_id,
        contractAddress: contract_address,
        metadata: metadata as any,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.log(`Registered new game: ${game_id} (${metadata.name})`);
  }

  private async processAssetSchemaRegisteredEvent(event: AssetSchemaRegisteredEvent): Promise<void> {
    const { game_id, asset_type, schema } = event;

    // Ensure game exists
    const game = await this.prisma.game.findUnique({
      where: { gameId: game_id },
    });

    if (!game) {
      throw new Error(`Game not found: ${game_id}`);
    }

    // Check if schema already exists and increment version
    const existingSchema = await this.prisma.assetSchema.findFirst({
      where: {
        gameId: game_id,
        assetType: asset_type,
      },
      orderBy: {
        version: 'desc',
      },
    });

    const version = existingSchema ? existingSchema.version + 1 : 1;

    await this.prisma.assetSchema.create({
      data: {
        gameId: game_id,
        assetType: asset_type,
        schema: schema as any,
        rarityLevels: schema.rarity_levels as any,
        categories: schema.categories as any,
        version,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.log(`Registered asset schema for game ${game_id}: ${asset_type} (v${version})`);
  }

  private async processRuleCreatedEvent(event: RuleCreatedEvent): Promise<void> {
    const { rule_id, game_id, conditions, description } = event;

    // Ensure game exists
    const game = await this.prisma.game.findUnique({
      where: { gameId: game_id },
    });

    if (!game) {
      throw new Error(`Game not found: ${game_id}`);
    }

    await this.prisma.rule.create({
      data: {
        ruleId: rule_id,
        gameId: game_id,
        name: rule_id, // Use rule_id as name for now
        description,
        conditions: conditions as any,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.log(`Created rule ${rule_id} for game ${game_id}`);
  }

  // Utility methods for manual processing and recovery

  async reprocessFailedEvents(limit = 100): Promise<number> {
    const failedEvents = await this.prisma.blockchainEvent.findMany({
      where: {
        processed: false,
      },
      take: limit,
      orderBy: {
        blockHeight: 'asc',
      },
    });

    let processedCount = 0;
    for (const rawEvent of failedEvents) {
      try {
        const event = rawEvent.eventData as unknown as ChimeraBlockchainEvent;
        const result = await this.processEvent(event);
        if (result.success) {
          processedCount++;
        }
      } catch (error) {
        this.logger.error(`Failed to reprocess event ${rawEvent.id}:`, error);
      }
    }

    this.logger.log(`Reprocessed ${processedCount} failed events`);
    return processedCount;
  }

  async getProcessingStats(): Promise<{
    totalEvents: number;
    processedEvents: number;
    failedEvents: number;
    eventsByType: Record<string, number>;
  }> {
    const [totalEvents, processedEvents, eventsByType] = await Promise.all([
      this.prisma.blockchainEvent.count(),
      this.prisma.blockchainEvent.count({ where: { processed: true } }),
      this.prisma.blockchainEvent.groupBy({
        by: ['eventType'],
        _count: {
          eventType: true,
        },
      }),
    ]);

    const failedEvents = totalEvents - processedEvents;
    const eventTypeStats = eventsByType.reduce((acc, item) => {
      acc[item.eventType] = item._count.eventType;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalEvents,
      processedEvents,
      failedEvents,
      eventsByType: eventTypeStats,
    };
  }

  async getLatestProcessedBlock(): Promise<bigint | null> {
    const latestEvent = await this.prisma.blockchainEvent.findFirst({
      where: { processed: true },
      orderBy: { blockHeight: 'desc' },
      select: { blockHeight: true },
    });

    return latestEvent?.blockHeight || null;
  }
}