import { Resolver, Query, Args } from '@nestjs/graphql';
import { AssetSchema, TraitDefinition } from './asset-schema.model';
import { AssetSchemaService } from './asset-schema.service';
import { AssetSchemaSearchInput, AssetSchemaConnection } from './asset-schema.dto';
import { PaginationInput } from '../common/pagination.dto';

@Resolver(() => AssetSchema)
export class AssetSchemaResolver {
  constructor(private readonly assetSchemaService: AssetSchemaService) {}

  @Query(() => AssetSchema, { nullable: true })
  async assetSchema(@Args('id') id: string): Promise<AssetSchema | null> {
    return this.assetSchemaService.findById(id);
  }

  @Query(() => AssetSchema, { nullable: true })
  async assetSchemaByGameAndType(
    @Args('gameId') gameId: string,
    @Args('assetType') assetType: string,
    @Args('version', { nullable: true }) version?: number,
  ): Promise<AssetSchema | null> {
    return this.assetSchemaService.findByGameAndAssetType(gameId, assetType, version);
  }

  @Query(() => AssetSchemaConnection)
  async assetSchemas(
    @Args('pagination', { nullable: true }) pagination: PaginationInput = {},
    @Args('search', { nullable: true }) search?: AssetSchemaSearchInput,
  ): Promise<AssetSchemaConnection> {
    return this.assetSchemaService.findMany(pagination, search);
  }

  @Query(() => [AssetSchema])
  async searchAssetSchemas(
    @Args('criteria') criteria: AssetSchemaSearchInput,
  ): Promise<AssetSchema[]> {
    return this.assetSchemaService.searchAssetSchemas(criteria);
  }

  @Query(() => [AssetSchema])
  async gameAssetSchemas(
    @Args('gameId') gameId: string,
    @Args('assetType', { nullable: true }) assetType?: string,
  ): Promise<AssetSchema[]> {
    return this.assetSchemaService.findByGame(gameId, assetType);
  }

  @Query(() => [String])
  async assetTypes(
    @Args('gameId', { nullable: true }) gameId?: string,
  ): Promise<string[]> {
    return this.assetSchemaService.getAssetTypes(gameId);
  }

  @Query(() => [TraitDefinition])
  async universalTraits(): Promise<TraitDefinition[]> {
    return this.assetSchemaService.getUniversalTraits();
  }

  @Query(() => [AssetSchema])
  async schemaVersions(
    @Args('gameId') gameId: string,
    @Args('assetType') assetType: string,
  ): Promise<AssetSchema[]> {
    return this.assetSchemaService.getSchemaVersions(gameId, assetType);
  }
}