import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from '../database/database.module';
import { IndexerService } from './services/indexer.service';
import { BlockchainClientService } from './services/blockchain-client.service';
import { EventProcessorService } from './services/event-processor.service';
import { EventQueueService, EVENT_QUEUE_NAME } from './services/event-queue.service';
import { IndexerController } from './indexer.controller';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD'),
          db: configService.get('REDIS_DB', 0),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: EVENT_QUEUE_NAME,
    }),
  ],
  providers: [
    {
      provide: 'INDEXER_CONFIG',
      useFactory: (configService: ConfigService) => ({
        rpcEndpoint: configService.get('BLOCKCHAIN_RPC_ENDPOINT', 'http://localhost:26657'),
        wsEndpoint: configService.get('BLOCKCHAIN_WS_ENDPOINT', 'ws://localhost:26657/websocket'),
        contracts: {
          chimeraId: configService.get('CHIMERA_ID_CONTRACT', ''),
          chimeraRegistry: configService.get('CHIMERA_REGISTRY_CONTRACT', ''),
          cScriptEngine: configService.get('C_SCRIPT_ENGINE_CONTRACT', ''),
        },
        startBlock: configService.get('START_BLOCK') ? BigInt(configService.get('START_BLOCK')) : undefined,
        batchSize: configService.get('SYNC_BATCH_SIZE', 100),
        syncInterval: configService.get('SYNC_INTERVAL', 30000),
        enableRealTimeSync: configService.get('ENABLE_REALTIME_SYNC', 'true') === 'true',
        enableHistoricalSync: configService.get('ENABLE_HISTORICAL_SYNC', 'true') === 'true',
      }),
      inject: [ConfigService],
    },
    {
      provide: BlockchainClientService,
      useFactory: (config: any) => new BlockchainClientService(config),
      inject: ['INDEXER_CONFIG'],
    },
    EventProcessorService,
    EventQueueService,
    IndexerService,
  ],
  controllers: [IndexerController],
  exports: [IndexerService, EventProcessorService, BlockchainClientService],
})
export class IndexerModule {}