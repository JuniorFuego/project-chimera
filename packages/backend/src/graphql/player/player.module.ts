import { Module } from '@nestjs/common';
import { PlayerService } from './player.service';
import { PlayerResolver } from './player.resolver';
import { StampModule } from '../stamp/stamp.module';
import { CacheService } from '../common/cache.service';

@Module({
  imports: [StampModule],
  providers: [PlayerService, PlayerResolver, CacheService],
  exports: [PlayerService],
})
export class PlayerModule {}