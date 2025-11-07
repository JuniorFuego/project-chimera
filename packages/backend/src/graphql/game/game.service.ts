import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Game } from './game.model';
import { GameFilter, GameSort, GameSearchInput, GameConnection } from './game.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Game | null> {
    const game = await this.prisma.game.findUnique({
      where: { id },
      include: {
        stamps: {
          include: {
            player: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        assetSchemas: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        rules: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        gameHistory: {
          include: {
            player: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    if (!game) {
      return null;
    }

    const totalPlayers = await this.prisma.gameHistory.count({
      where: { gameId: game.gameId },
    });

    const totalStamps = await this.prisma.stamp.count({
      where: { gameId: game.gameId },
    });

    return {
      ...game,
      metadata: game.metadata as any,
      createdAt: game.createdAt.toISOString(),
      updatedAt: game.updatedAt.toISOString(),
      stamps: game.stamps.map(stamp => ({
        ...stamp,
        timestamp: stamp.timestamp.toISOString(),
      })),
      assetSchemas: game.assetSchemas.map(schema => ({
        ...schema,
        createdAt: schema.createdAt.toISOString(),
        updatedAt: schema.updatedAt.toISOString(),
      })),
      rules: game.rules.map(rule => ({
        ...rule,
        createdAt: rule.createdAt.toISOString(),
        updatedAt: rule.updatedAt.toISOString(),
      })),
      gameHistory: game.gameHistory.map(history => ({
        ...history,
        firstPlayed: history.firstPlayed.toISOString(),
        lastPlayed: history.lastPlayed.toISOString(),
      })),
      totalPlayers,
      totalStamps,
    };
  }

  async findByGameId(gameId: string): Promise<Game | null> {
    const game = await this.prisma.game.findUnique({
      where: { gameId },
      include: {
        stamps: {
          include: {
            player: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        assetSchemas: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        rules: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        gameHistory: {
          include: {
            player: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
        },
      },
    });

    if (!game) {
      return null;
    }

    const totalPlayers = await this.prisma.gameHistory.count({
      where: { gameId: game.gameId },
    });

    const totalStamps = await this.prisma.stamp.count({
      where: { gameId: game.gameId },
    });

    return {
      ...game,
      metadata: game.metadata as any,
      createdAt: game.createdAt.toISOString(),
      updatedAt: game.updatedAt.toISOString(),
      stamps: game.stamps.map(stamp => ({
        ...stamp,
        timestamp: stamp.timestamp.toISOString(),
      })),
      assetSchemas: game.assetSchemas.map(schema => ({
        ...schema,
        createdAt: schema.createdAt.toISOString(),
        updatedAt: schema.updatedAt.toISOString(),
      })),
      rules: game.rules.map(rule => ({
        ...rule,
        createdAt: rule.createdAt.toISOString(),
        updatedAt: rule.updatedAt.toISOString(),
      })),
      gameHistory: game.gameHistory.map(history => ({
        ...history,
        firstPlayed: history.firstPlayed.toISOString(),
        lastPlayed: history.lastPlayed.toISOString(),
      })),
      totalPlayers,
      totalStamps,
    };
  }

  async findMany(
    pagination: PaginationInput,
    searchInput?: GameSearchInput,
  ): Promise<GameConnection> {
    const where = this.buildWhereClause(searchInput?.filter, searchInput?.query);
    const orderBy = this.buildOrderByClause(searchInput?.sort);

    // Get total count
    const totalCount = await this.prisma.game.count({ where });

    // Handle cursor-based pagination
    const take = pagination.first || 20;
    const skip = pagination.after ? 1 : 0;
    const cursor = pagination.after ? { id: pagination.after } : undefined;

    const games = await this.prisma.game.findMany({
      where,
      orderBy,
      take,
      skip,
      cursor,
      include: {
        stamps: {
          include: {
            player: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
          take: 10, // Limit stamps for performance
        },
        assetSchemas: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        rules: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        gameHistory: {
          include: {
            player: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
          take: 10, // Limit history for performance
        },
      },
    });

    // Calculate stats for each game
    const gamesWithStats = await Promise.all(
      games.map(async (game) => {
        const totalPlayers = await this.prisma.gameHistory.count({
          where: { gameId: game.gameId },
        });

        const totalStamps = await this.prisma.stamp.count({
          where: { gameId: game.gameId },
        });

        return {
          ...game,
          metadata: game.metadata as any,
          createdAt: game.createdAt.toISOString(),
          updatedAt: game.updatedAt.toISOString(),
          stamps: game.stamps.map(stamp => ({
            ...stamp,
            timestamp: stamp.timestamp.toISOString(),
          })),
          assetSchemas: game.assetSchemas.map(schema => ({
            ...schema,
            createdAt: schema.createdAt.toISOString(),
            updatedAt: schema.updatedAt.toISOString(),
          })),
          rules: game.rules.map(rule => ({
            ...rule,
            createdAt: rule.createdAt.toISOString(),
            updatedAt: rule.updatedAt.toISOString(),
          })),
          gameHistory: game.gameHistory.map(history => ({
            ...history,
            firstPlayed: history.firstPlayed.toISOString(),
            lastPlayed: history.lastPlayed.toISOString(),
          })),
          totalPlayers,
          totalStamps,
        };
      })
    );

    const edges = gamesWithStats.map((game) => ({
      cursor: game.id,
      node: game,
    }));

    const hasNextPage = games.length === take;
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

  async searchGames(searchInput: GameSearchInput): Promise<Game[]> {
    const where = this.buildWhereClause(searchInput.filter, searchInput.query);
    const orderBy = this.buildOrderByClause(searchInput.sort);

    const games = await this.prisma.game.findMany({
      where,
      orderBy,
      take: 50, // Limit search results
      include: {
        stamps: {
          include: {
            player: true,
          },
          orderBy: {
            timestamp: 'desc',
          },
          take: 5, // Limit stamps for performance
        },
        assetSchemas: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        rules: {
          where: { active: true },
          orderBy: {
            createdAt: 'desc',
          },
        },
        gameHistory: {
          include: {
            player: true,
          },
          orderBy: {
            lastPlayed: 'desc',
          },
          take: 5, // Limit history for performance
        },
      },
    });

    return Promise.all(
      games.map(async (game) => {
        const totalPlayers = await this.prisma.gameHistory.count({
          where: { gameId: game.gameId },
        });

        const totalStamps = await this.prisma.stamp.count({
          where: { gameId: game.gameId },
        });

        return {
          ...game,
          metadata: game.metadata as any,
          createdAt: game.createdAt.toISOString(),
          updatedAt: game.updatedAt.toISOString(),
          stamps: game.stamps.map(stamp => ({
            ...stamp,
            timestamp: stamp.timestamp.toISOString(),
          })),
          assetSchemas: game.assetSchemas.map(schema => ({
            ...schema,
            createdAt: schema.createdAt.toISOString(),
            updatedAt: schema.updatedAt.toISOString(),
          })),
          rules: game.rules.map(rule => ({
            ...rule,
            createdAt: rule.createdAt.toISOString(),
            updatedAt: rule.updatedAt.toISOString(),
          })),
          gameHistory: game.gameHistory.map(history => ({
            ...history,
            firstPlayed: history.firstPlayed.toISOString(),
            lastPlayed: history.lastPlayed.toISOString(),
          })),
          totalPlayers,
          totalStamps,
        };
      })
    );
  }

  private buildWhereClause(filter?: GameFilter, query?: string): Prisma.GameWhereInput {
    const where: Prisma.GameWhereInput = {};

    if (query) {
      where.OR = [
        { gameId: { contains: query, mode: 'insensitive' } },
        { name: { contains: query, mode: 'insensitive' } },
        { contractAddress: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (filter?.gameId) {
      where.gameId = this.buildStringFilter(filter.gameId);
    }

    if (filter?.name) {
      where.name = this.buildStringFilter(filter.name);
    }

    if (filter?.contractAddress) {
      where.contractAddress = this.buildStringFilter(filter.contractAddress);
    }

    if (filter?.active) {
      where.active = filter.active.equals;
    }

    if (filter?.createdAt) {
      where.createdAt = this.buildDateTimeFilter(filter.createdAt);
    }

    return where;
  }

  private buildOrderByClause(sort?: GameSort): Prisma.GameOrderByWithRelationInput[] {
    const orderBy: Prisma.GameOrderByWithRelationInput[] = [];

    if (sort?.name) {
      orderBy.push({ name: sort.name });
    }

    if (sort?.createdAt) {
      orderBy.push({ createdAt: sort.createdAt });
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