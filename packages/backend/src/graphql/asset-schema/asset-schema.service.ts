import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AssetSchema, TraitDefinition } from './asset-schema.model';
import { AssetSchemaFilter, AssetSchemaSort, AssetSchemaSearchInput, AssetSchemaConnection } from './asset-schema.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AssetSchemaService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<AssetSchema | null> {
    const assetSchema = await this.prisma.assetSchema.findUnique({
      where: { id },
      include: {
        game: true,
      },
    });

    if (!assetSchema) {
      return null;
    }

    return {
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    };
  }

  async findByGame(gameId: string, assetType?: string): Promise<AssetSchema[]> {
    const where: Prisma.AssetSchemaWhereInput = { 
      gameId,
      active: true,
    };
    
    if (assetType) {
      where.assetType = assetType;
    }

    const assetSchemas = await this.prisma.assetSchema.findMany({
      where,
      include: {
        game: true,
      },
      orderBy: [
        { assetType: 'asc' },
        { version: 'desc' },
      ],
    });

    return assetSchemas.map(assetSchema => ({
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    }));
  }

  async findByGameAndAssetType(gameId: string, assetType: string, version?: number): Promise<AssetSchema | null> {
    const where: Prisma.AssetSchemaWhereInput = {
      gameId,
      assetType,
      active: true,
    };

    if (version) {
      where.version = version;
    }

    const assetSchema = await this.prisma.assetSchema.findFirst({
      where,
      include: {
        game: true,
      },
      orderBy: {
        version: 'desc', // Get latest version if no specific version requested
      },
    });

    if (!assetSchema) {
      return null;
    }

    return {
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    };
  }

  async findMany(
    pagination: PaginationInput,
    searchInput?: AssetSchemaSearchInput,
  ): Promise<AssetSchemaConnection> {
    const where = this.buildWhereClause(searchInput?.filter, searchInput?.query);
    const orderBy = this.buildOrderByClause(searchInput?.sort);

    // Get total count
    const totalCount = await this.prisma.assetSchema.count({ where });

    // Handle cursor-based pagination
    const take = pagination.first || 20;
    const skip = pagination.after ? 1 : 0;
    const cursor = pagination.after ? { id: pagination.after } : undefined;

    const assetSchemas = await this.prisma.assetSchema.findMany({
      where,
      orderBy,
      take,
      skip,
      cursor,
      include: {
        game: true,
      },
    });

    const assetSchemasWithFormattedData = assetSchemas.map(assetSchema => ({
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    }));

    const edges = assetSchemasWithFormattedData.map((assetSchema) => ({
      cursor: assetSchema.id,
      node: assetSchema,
    }));

    const hasNextPage = assetSchemas.length === take;
    const hasPreviousPage = !!pagination.after;

    return {
      edges,
      pageInfo: {
        hasNextPage,
        hasPreviousPage,
        startCursor: edges[0]?.cursor,
        endCursor: edges[edges.length - 1]?.cursor,
      },
      totalCount,
    };
  }

  async searchAssetSchemas(searchInput: AssetSchemaSearchInput): Promise<AssetSchema[]> {
    const where = this.buildWhereClause(searchInput.filter, searchInput.query);
    const orderBy = this.buildOrderByClause(searchInput.sort);

    const assetSchemas = await this.prisma.assetSchema.findMany({
      where,
      orderBy,
      take: 50, // Limit search results
      include: {
        game: true,
      },
    });

    return assetSchemas.map(assetSchema => ({
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    }));
  }

  async getAssetTypes(gameId?: string): Promise<string[]> {
    const where: Prisma.AssetSchemaWhereInput = { active: true };
    if (gameId) {
      where.gameId = gameId;
    }

    const result = await this.prisma.assetSchema.groupBy({
      by: ['assetType'],
      where,
      orderBy: {
        assetType: 'asc',
      },
    });

    return result.map(item => item.assetType);
  }

  async getUniversalTraits(): Promise<TraitDefinition[]> {
    const assetSchemas = await this.prisma.assetSchema.findMany({
      where: { active: true },
      select: { schema: true },
    });

    const allTraits = new Map<string, TraitDefinition>();

    assetSchemas.forEach(assetSchema => {
      const traits = assetSchema.schema as TraitDefinition[];
      traits.forEach(trait => {
        if (trait.universal && !allTraits.has(trait.name)) {
          allTraits.set(trait.name, trait);
        }
      });
    });

    return Array.from(allTraits.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getSchemaVersions(gameId: string, assetType: string): Promise<AssetSchema[]> {
    const assetSchemas = await this.prisma.assetSchema.findMany({
      where: {
        gameId,
        assetType,
      },
      include: {
        game: true,
      },
      orderBy: {
        version: 'desc',
      },
    });

    return assetSchemas.map(assetSchema => ({
      ...assetSchema,
      schema: assetSchema.schema as TraitDefinition[],
      rarityLevels: assetSchema.rarityLevels as string[],
      categories: assetSchema.categories as string[],
      createdAt: assetSchema.createdAt.toISOString(),
      updatedAt: assetSchema.updatedAt.toISOString(),
    }));
  }

  private buildWhereClause(filter?: AssetSchemaFilter, query?: string): Prisma.AssetSchemaWhereInput {
    const where: Prisma.AssetSchemaWhereInput = {};

    if (query) {
      where.OR = [
        { gameId: { contains: query, mode: 'insensitive' } },
        { assetType: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (filter?.gameId) {
      where.gameId = this.buildStringFilter(filter.gameId);
    }

    if (filter?.assetType) {
      where.assetType = this.buildStringFilter(filter.assetType);
    }

    if (filter?.version) {
      where.version = this.buildIntFilter(filter.version);
    }

    if (filter?.active) {
      where.active = filter.active.equals;
    }

    if (filter?.createdAt) {
      where.createdAt = this.buildDateTimeFilter(filter.createdAt);
    }

    if (filter?.updatedAt) {
      where.updatedAt = this.buildDateTimeFilter(filter.updatedAt);
    }

    return where;
  }

  private buildOrderByClause(sort?: AssetSchemaSort): Prisma.AssetSchemaOrderByWithRelationInput[] {
    const orderBy: Prisma.AssetSchemaOrderByWithRelationInput[] = [];

    if (sort?.assetType) {
      orderBy.push({ assetType: sort.assetType });
    }

    if (sort?.version) {
      orderBy.push({ version: sort.version });
    }

    if (sort?.createdAt) {
      orderBy.push({ createdAt: sort.createdAt });
    }

    if (sort?.updatedAt) {
      orderBy.push({ updatedAt: sort.updatedAt });
    }

    // Default sort by asset type and version
    if (orderBy.length === 0) {
      orderBy.push({ assetType: 'asc' });
      orderBy.push({ version: 'desc' });
    }

    return orderBy;
  }

  private buildStringFilter(filter: any): Prisma.StringFilter {
    const result: Prisma.StringFilter = {};

    if (filter.equals) result.equals = filter.equals;
    if (filter.contains) result.contains = filter.contains;
    if (filter.startsWith) result.startsWith = filter.startsWith;
    if (filter.endsWith) result.endsWith = filter.endsWith;
    if (filter.in) result.in = filter.in;
    if (filter.notIn) result.notIn = filter.notIn;

    return result;
  }

  private buildIntFilter(filter: any): Prisma.IntFilter {
    const result: Prisma.IntFilter = {};

    if (filter.equals) result.equals = filter.equals;
    if (filter.gt) result.gt = filter.gt;
    if (filter.gte) result.gte = filter.gte;
    if (filter.lt) result.lt = filter.lt;
    if (filter.lte) result.lte = filter.lte;
    if (filter.in) result.in = filter.in;
    if (filter.notIn) result.notIn = filter.notIn;

    return result;
  }

  private buildDateTimeFilter(filter: any): Prisma.DateTimeFilter {
    const result: Prisma.DateTimeFilter = {};

    if (filter.equals) result.equals = new Date(filter.equals);
    if (filter.gt) result.gt = new Date(filter.gt);
    if (filter.gte) result.gte = new Date(filter.gte);
    if (filter.lt) result.lt = new Date(filter.lt);
    if (filter.lte) result.lte = new Date(filter.lte);

    return result;
  }
}