import { Module } from '@nestjs/common';
import { RuleService } from './rule.service';
import { RuleResolver } from './rule.resolver';

@Module({
  providers: [RuleService, RuleResolver],
  exports: [RuleService],
})
export class RuleModule {}