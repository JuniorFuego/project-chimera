import { Module } from '@nestjs/common';
import { StampService } from './stamp.service';
import { StampResolver } from './stamp.resolver';

@Module({
  providers: [StampService, StampResolver],
  exports: [StampService],
})
export class StampModule {}