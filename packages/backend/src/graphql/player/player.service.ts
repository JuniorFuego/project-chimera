import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../common/cache.service';
import { Player, PlayerStats, RarityBreakdown, CategoryBreakdown } from './player.model';
import { PlayerFilter, PlayerSort, PlayerSearchInput, PlayerConnection } from './player.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PlayerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService,
  ) {}

  async findById(id: string): Promise<Player | null> {
    // Try cache first
    const cacheKey = this.cacheService.generatePlayerKey(id);
    const cachedPlayer = await this.cacheService.get<Player>(cacheKey);
    if (cachedPlayer) {
      return cachedPlayer;
    }

    const player = await this.prisma.player.findUnique({
      where: { id },
      include: {
        stamps: {
          include: {
            game: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        gameHistory: {
          include: {
            game: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    if (!player) {
      return null;
    }

    const stats = await this.calculatePlayerStats(id);

    const result: Player = {
      ...player,
      createdAt: player.createdAt.toISOString(),
      updatedAt: player.updatedAt.toISOString(),
      stamps: player.stamps.map(stamp => ({
        id: stamp.id,
        playerId: stamp.playerId,
        gameId: stamp.gameId,
        achievementType: stamp.achievementType,
        value: stamp.value,
        metadata: stamp.metadata,
        timestamp: stamp.timestamp.toISOString(),
        verified: stamp.verified,
        blockHeight: stamp.blockHeight?.toString(),
        txHash: stamp.txHash,
      })),
      gameHistory: player.gameHistory.map(history => ({
        id: history.id,
        playerId: history.playerId,
        gameId: history.gameId,
        firstPlayed: history.firstPlayed.toISOString(),
        lastPlayed: history.lastPlayed.toISOString(),
        totalStamps: history.totalStamps,
      })),
      stats,
    };

    // Cache the result for 5 minutes
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findByPassportId(passportId: string): Promise<Player | null> {
    const player = await this.prisma.player.findUnique({
      where: { passportId },
      include: {
        stamps: {
          include: {
            game: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        gameHistory: {
          include: {
            game: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    if (!player) {
      return null;
    }

    const stats = await this.calculatePlayerStats(player.id);

    return {
      ...player,
      createdAt: player.createdAt.toISOString(),
      updatedAt: player.updatedAt.toISOString(),
      stamps: player.stamps.map(stamp => ({
        id: stamp.id,
        playerId: stamp.playerId,
        gameId: stamp.gameId,
        achievementType: stamp.achievementType,
        value: stamp.value,
        metadata: stamp.metadata,
        timestamp: stamp.timestamp.toISOString(),
        verified: stamp.verified,
        blockHeight: stamp.blockHeight?.toString(),
        txHash: stamp.txHash,
      })),
      gameHistory: player.gameHistory.map(history => ({
        id: history.id,
        playerId: history.playerId,
        gameId: history.gameId,
        firstPlayed: history.firstPlayed.toISOString(),
        lastPlayed: history.lastPlayed.toISOString(),
        totalStamps: history.totalStamps,
      })),
      stats,
    };
  }

  async findMany(
    pagination: PaginationInput,
    searchInput?: PlayerSearchInput,
  ): Promise<PlayerConnection> {
    const where = this.buildWhereClause(searchInput?.filter, searchInput?.query);
    const orderBy = this.buildOrderByClause(searchInput?.sort);

    // Get total count
    const totalCount = await this.prisma.player.count({ where });

    // Handle cursor-based pagination
    const take = pagination.first || 20;
    const skip = pagination.after ? 1 : 0;
    const cursor = pagination.after ? { id: pagination.after } : undefined;

    const players = await this.prisma.player.findMany({
      where,
      orderBy,
      take,
      skip,
      cursor,
      include: {
        stamps: {
          include: {
            game: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        gameHistory: {
          include: {
            game: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    // Calculate stats for each player (could be optimized with batch queries)
    const playersWithStats = await Promise.all(
      players.map(async (player) => {
        const stats = await this.calculatePlayerStats(player.id);
        return {
          ...player,
          createdAt: player.createdAt.toISOString(),
          updatedAt: player.updatedAt.toISOString(),
          stamps: player.stamps.map(stamp => ({
            id: stamp.id,
            playerId: stamp.playerId,
            gameId: stamp.gameId,
            achievementType: stamp.achievementType,
            value: stamp.value,
            metadata: stamp.metadata,
            timestamp: stamp.timestamp.toISOString(),
            verified: stamp.verified,
            blockHeight: stamp.blockHeight?.toString(),
            txHash: stamp.txHash,
          })),
          gameHistory: player.gameHistory.map(history => ({
            id: history.id,
            playerId: history.playerId,
            gameId: history.gameId,
            firstPlayed: history.firstPlayed.toISOString(),
            lastPlayed: history.lastPlayed.toISOString(),
            totalStamps: history.totalStamps,
          })),
          stats,
        };
      })
    );

    const edges = playersWithStats.map((player) => ({
      cursor: player.id,
      node: player,
    }));

    const hasNextPage = players.length === take;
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

  async searchPlayers(searchInput: PlayerSearchInput): Promise<Player[]> {
    const where = this.buildWhereClause(searchInput.filter, searchInput.query);
    const orderBy = this.buildOrderByClause(searchInput.sort);

    const players = await this.prisma.player.findMany({
      where,
      orderBy,
      take: 50, // Limit search results
      include: {
        stamps: {
          include: {
            game: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        gameHistory: {
          include: {
            game: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    return Promise.all(
      players.map(async (player) => {
        const stats = await this.calculatePlayerStats(player.id);
        return {
          ...player,
          createdAt: player.createdAt.toISOString(),
          updatedAt: player.updatedAt.toISOString(),
          stamps: player.stamps.map(stamp => ({
            id: stamp.id,
            playerId: stamp.playerId,
            gameId: stamp.gameId,
            achievementType: stamp.achievementType,
            value: stamp.value,
            metadata: stamp.metadata,
            timestamp: stamp.timestamp.toISOString(),
            verified: stamp.verified,
            blockHeight: stamp.blockHeight?.toString(),
            txHash: stamp.txHash,
          })),
          gameHistory: player.gameHistory.map(history => ({
            id: history.id,
            playerId: history.playerId,
            gameId: history.gameId,
            firstPlayed: history.firstPlayed.toISOString(),
            lastPlayed: history.lastPlayed.toISOString(),
            totalStamps: history.totalStamps,
          })),
          stats,
        };
      })
    );
  }

  private async calculatePlayerStats(playerId: string): Promise<PlayerStats> {
    // Try cache first
    const cacheKey = this.cacheService.generatePlayerStatsKey(playerId);
    const cachedStats = await this.cacheService.get<PlayerStats>(cacheKey);
    if (cachedStats) {
      return cachedStats;
    }

    // Get all stamps for the player
    const stamps = await this.prisma.stamp.findMany({
      where: { playerId },
      include: { game: true },
      orderBy: { timestamp: 'asc' },
    });

    // Get unique games played
    const gameHistory = await this.prisma.gameHistory.findMany({
      where: { playerId },
    });

    const totalAchievements = stamps.length;
    const gamesPlayed = gameHistory.length;

    // Calculate rarity breakdown (simplified - would need asset schema integration)
    const rarityBreakdown: RarityBreakdown = {
      common: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
    };

    // For now, use simple heuristics for rarity
    stamps.forEach(stamp => {
      const value = parseInt(stamp.value) || 0;
      if (value >= 100) rarityBreakdown.legendary++;
      else if (value >= 50) rarityBreakdown.epic++;
      else if (value >= 20) rarityBreakdown.rare++;
      else rarityBreakdown.common++;
    });

    // Calculate category breakdown
    const categoryMap = new Map<string, number>();
    stamps.forEach(stamp => {
      const category = stamp.achievementType;
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    });

    const categoryBreakdown: CategoryBreakdown[] = Array.from(categoryMap.entries()).map(
      ([category, count]) => ({ category, count })
    );

    const firstAchievement = stamps[0]?.timestamp.toISOString();
    const lastActivity = stamps[stamps.length - 1]?.timestamp.toISOString();

    const stats = {
      totalAchievements,
      gamesPlayed,
      rarityBreakdown,
      categoryBreakdown,
      firstAchievement,
      lastActivity,
    };

    // Cache stats for 10 minutes
    await this.cacheService.set(cacheKey, stats, 600);

    return stats;
  }

  private buildWhereClause(filter?: PlayerFilter, query?: string): Prisma.PlayerWhereInput {
    const where: Prisma.PlayerWhereInput = {};

    if (query) {
      where.OR = [
        { id: { contains: query, mode: 'insensitive' } },
        { passportId: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (filter?.id) {
      where.id = this.buildStringFilter(filter.id);
    }

    if (filter?.passportId) {
      where.passportId = this.buildStringFilter(filter.passportId);
    }

    if (filter?.createdAt) {
      where.createdAt = this.buildDateTimeFilter(filter.createdAt);
    }

    if (filter?.updatedAt) {
      where.updatedAt = this.buildDateTimeFilter(filter.updatedAt);
    }

    return where;
  }

  private buildOrderByClause(sort?: PlayerSort): Prisma.PlayerOrderByWithRelationInput[] {
    const orderBy: Prisma.PlayerOrderByWithRelationInput[] = [];

    if (sort?.createdAt) {
      orderBy.push({ createdAt: sort.createdAt });
    }

    if (sort?.updatedAt) {
      orderBy.push({ updatedAt: sort.updatedAt });
    }

    // Default sort by creation date
    if (orderBy.length === 0) {
      orderBy.push({ createdAt: 'desc' });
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