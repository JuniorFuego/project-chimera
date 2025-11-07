import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Stamp } from './stamp.model';
import { StampFilter, StampSort, StampSearchInput, StampConnection } from './stamp.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class StampService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Stamp | null> {
    const stamp = await this.prisma.stamp.findUnique({
      where: { id },
      include: {
        player: true,
        game: true,
      },
    });

    if (!stamp) {
      return null;
    }

    return {
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    };
  }

  async findByPlayer(playerId: string, gameId?: string, limit?: number): Promise<Stamp[]> {
    const where: Prisma.StampWhereInput = { playerId };
    if (gameId) {
      where.gameId = gameId;
    }

    const stamps = await this.prisma.stamp.findMany({
      where,
      include: {
        player: true,
        game: true,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit || 100,
    });

    return stamps.map(stamp => ({
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    }));
  }

  async findByGame(gameId: string, limit?: number): Promise<Stamp[]> {
    const stamps = await this.prisma.stamp.findMany({
      where: { gameId },
      include: {
        player: true,
        game: true,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit || 100,
    });

    return stamps.map(stamp => ({
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    }));
  }

  async findMany(
    pagination: PaginationInput,
    searchInput?: StampSearchInput,
  ): Promise<StampConnection> {
    const where = this.buildWhereClause(searchInput?.filter, searchInput?.query);
    const orderBy = this.buildOrderByClause(searchInput?.sort);

    // Get total count
    const totalCount = await this.prisma.stamp.count({ where });

    // Handle cursor-based pagination
    const take = pagination.first || 20;
    const skip = pagination.after ? 1 : 0;
    const cursor = pagination.after ? { id: pagination.after } : undefined;

    const stamps = await this.prisma.stamp.findMany({
      where,
      orderBy,
      take,
      skip,
      cursor,
      include: {
        player: true,
        game: true,
      },
    });

    const stampsWithFormattedData = stamps.map(stamp => ({
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    }));

    const edges = stampsWithFormattedData.map((stamp) => ({
      cursor: stamp.id,
      node: stamp,
    }));

    const hasNextPage = stamps.length === take;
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

  async searchStamps(searchInput: StampSearchInput): Promise<Stamp[]> {
    const where = this.buildWhereClause(searchInput.filter, searchInput.query);
    const orderBy = this.buildOrderByClause(searchInput.sort);

    const stamps = await this.prisma.stamp.findMany({
      where,
      orderBy,
      take: 100, // Limit search results
      include: {
        player: true,
        game: true,
      },
    });

    return stamps.map(stamp => ({
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    }));
  }

  async getAchievementTypes(gameId?: string): Promise<string[]> {
    const where: Prisma.StampWhereInput = {};
    if (gameId) {
      where.gameId = gameId;
    }

    const result = await this.prisma.stamp.groupBy({
      by: ['achievementType'],
      where,
      orderBy: {
        achievementType: 'asc',
      },
    });

    return result.map(item => item.achievementType);
  }

  async getStampsByAchievementType(
    achievementType: string,
    gameId?: string,
    limit?: number,
  ): Promise<Stamp[]> {
    const where: Prisma.StampWhereInput = { achievementType };
    if (gameId) {
      where.gameId = gameId;
    }

    const stamps = await this.prisma.stamp.findMany({
      where,
      include: {
        player: true,
        game: true,
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit || 50,
    });

    return stamps.map(stamp => ({
      ...stamp,
      blockHeight: stamp.blockHeight?.toString(),
      timestamp: stamp.timestamp.toISOString(),
    }));
  }

  private buildWhereClause(filter?: StampFilter, query?: string): Prisma.StampWhereInput {
    const where: Prisma.StampWhereInput = {};

    if (query) {
      where.OR = [
        { playerId: { contains: query, mode: 'insensitive' } },
        { gameId: { contains: query, mode: 'insensitive' } },
        { achievementType: { contains: query, mode: 'insensitive' } },
        { value: { contains: query, mode: 'insensitive' } },
        { txHash: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (filter?.playerId) {
      where.playerId = this.buildStringFilter(filter.playerId);
    }

    if (filter?.gameId) {
      where.gameId = this.buildStringFilter(filter.gameId);
    }

    if (filter?.achievementType) {
      where.achievementType = this.buildStringFilter(filter.achievementType);
    }

    if (filter?.value) {
      where.value = this.buildStringFilter(filter.value);
    }

    if (filter?.verified) {
      where.verified = filter.verified.equals;
    }

    if (filter?.timestamp) {
      where.timestamp = this.buildDateTimeFilter(filter.timestamp);
    }

    if (filter?.txHash) {
      where.txHash = this.buildStringFilter(filter.txHash);
    }

    return where;
  }

  private buildOrderByClause(sort?: StampSort): Prisma.StampOrderByWithRelationInput[] {
    const orderBy: Prisma.StampOrderByWithRelationInput[] = [];

    if (sort?.timestamp) {
      orderBy.push({ timestamp: sort.timestamp });
    }

    if (sort?.achievementType) {
      orderBy.push({ achievementType: sort.achievementType });
    }

    if (sort?.value) {
      orderBy.push({ value: sort.value });
    }

    // Default sort by timestamp
    if (orderBy.length === 0) {
      orderBy.push({ timestamp: 'desc' });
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