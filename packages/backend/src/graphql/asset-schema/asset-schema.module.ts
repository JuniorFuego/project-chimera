import { Module } from '@nestjs/common';
import { AssetSchemaService } from './asset-schema.service';
import { AssetSchemaResolver } from './asset-schema.resolver';

@Module({
  providers: [AssetSchemaService, AssetSchemaResolver],
  exports: [AssetSchemaService],
})
export class AssetSchemaModule {}