import { Module } from '@nestjs/common';
import { GameService } from './game.service';
import { GameResolver } from './game.resolver';
import { StampModule } from '../stamp/stamp.module';
import { AssetSchemaModule } from '../asset-schema/asset-schema.module';
import { RuleModule } from '../rule/rule.module';

@Module({
  imports: [StampModule, AssetSchemaModule, RuleModule],
  providers: [GameService, GameResolver],
  exports: [GameService],
})
export class GameModule {}