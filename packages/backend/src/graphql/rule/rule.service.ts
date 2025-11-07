import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Rule, Condition, ConditionType, Operator, LogicalOperator } from './rule.model';
import { RuleFilter, RuleSort, RuleSearchInput, RuleConnection, RuleEvaluationResult } from './rule.dto';
import { PaginationInput } from '../common/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class RuleService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Rule | null> {
    const rule = await this.prisma.rule.findUnique({
      where: { id },
      include: {
        game: true,
      },
    });

    if (!rule) {
      return null;
    }

    return {
      ...rule,
      conditions: rule.conditions as Condition[],
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    };
  }

  async findByRuleId(ruleId: string): Promise<Rule | null> {
    const rule = await this.prisma.rule.findUnique({
      where: { ruleId },
      include: {
        game: true,
      },
    });

    if (!rule) {
      return null;
    }

    return {
      ...rule,
      conditions: rule.conditions as Condition[],
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    };
  }

  async findByGame(gameId: string, active?: boolean): Promise<Rule[]> {
    const where: Prisma.RuleWhereInput = { gameId };
    if (active !== undefined) {
      where.active = active;
    }

    const rules = await this.prisma.rule.findMany({
      where,
      include: {
        game: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return rules.map(rule => ({
      ...rule,
      conditions: rule.conditions as Condition[],
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    }));
  }

  async findMany(
    pagination: PaginationInput,
    searchInput?: RuleSearchInput,
  ): Promise<RuleConnection> {
    const where = this.buildWhereClause(searchInput?.filter, searchInput?.query);
    const orderBy = this.buildOrderByClause(searchInput?.sort);

    // Get total count
    const totalCount = await this.prisma.rule.count({ where });

    // Handle cursor-based pagination
    const take = pagination.first || 20;
    const skip = pagination.after ? 1 : 0;
    const cursor = pagination.after ? { id: pagination.after } : undefined;

    const rules = await this.prisma.rule.findMany({
      where,
      orderBy,
      take,
      skip,
      cursor,
      include: {
        game: true,
      },
    });

    const rulesWithFormattedData = rules.map(rule => ({
      ...rule,
      conditions: rule.conditions as Condition[],
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    }));

    const edges = rulesWithFormattedData.map((rule) => ({
      cursor: rule.id,
      node: rule,
    }));

    const hasNextPage = rules.length === take;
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

  async searchRules(searchInput: RuleSearchInput): Promise<Rule[]> {
    const where = this.buildWhereClause(searchInput.filter, searchInput.query);
    const orderBy = this.buildOrderByClause(searchInput.sort);

    const rules = await this.prisma.rule.findMany({
      where,
      orderBy,
      take: 50, // Limit search results
      include: {
        game: true,
      },
    });

    return rules.map(rule => ({
      ...rule,
      conditions: rule.conditions as Condition[],
      createdAt: rule.createdAt.toISOString(),
      updatedAt: rule.updatedAt.toISOString(),
    }));
  }

  async evaluateRule(ruleId: string, playerId: string): Promise<RuleEvaluationResult> {
    const evaluatedAt = new Date().toISOString();

    try {
      const rule = await this.findByRuleId(ruleId);
      if (!rule) {
        return {
          ruleId,
          playerId,
          result: false,
          error: 'Rule not found',
          evaluatedAt,
        };
      }

      if (!rule.active) {
        return {
          ruleId,
          playerId,
          result: false,
          error: 'Rule is not active',
          evaluatedAt,
        };
      }

      // Get player data for evaluation
      const player = await this.prisma.player.findUnique({
        where: { id: playerId },
        include: {
          stamps: {
            include: {
              game: true,
            },
          },
          gameHistory: {
            include: {
              game: true,
            },
          },
        },
      });

      if (!player) {
        return {
          ruleId,
          playerId,
          result: false,
          error: 'Player not found',
          evaluatedAt,
        };
      }

      // Evaluate conditions
      const result = await this.evaluateConditions(rule.conditions, player);

      return {
        ruleId,
        playerId,
        result,
        evaluatedAt,
      };
    } catch (error) {
      return {
        ruleId,
        playerId,
        result: false,
        error: error.message,
        evaluatedAt,
      };
    }
  }

  private async evaluateConditions(conditions: Condition[], player: any): Promise<boolean> {
    if (conditions.length === 0) {
      return true;
    }

    let result = await this.evaluateCondition(conditions[0], player);

    for (let i = 1; i < conditions.length; i++) {
      const condition = conditions[i];
      const conditionResult = await this.evaluateCondition(condition, player);
      
      // Use the logical operator from the previous condition
      const logicalOperator = conditions[i - 1].logicalOperator || LogicalOperator.AND;
      
      if (logicalOperator === LogicalOperator.AND) {
        result = result && conditionResult;
      } else {
        result = result || conditionResult;
      }
    }

    return result;
  }

  private async evaluateCondition(condition: Condition, player: any): Promise<boolean> {
    switch (condition.conditionType) {
      case ConditionType.ACHIEVEMENT:
        return this.evaluateAchievementCondition(condition, player);
      
      case ConditionType.STAMP_COUNT:
        return this.evaluateStampCountCondition(condition, player);
      
      case ConditionType.GAME_HISTORY:
        return this.evaluateGameHistoryCondition(condition, player);
      
      case ConditionType.ASSET_TRAIT:
        // Asset trait evaluation would require integration with asset schemas
        // For now, return false as this is complex cross-game logic
        return false;
      
      default:
        return false;
    }
  }

  private evaluateAchievementCondition(condition: Condition, player: any): boolean {
    const relevantStamps = player.stamps.filter((stamp: any) => {
      const matchesType = stamp.achievementType === condition.target;
      const matchesGame = !condition.sourceGame || stamp.gameId === condition.sourceGame;
      return matchesType && matchesGame;
    });

    if (relevantStamps.length === 0) {
      return false;
    }

    switch (condition.operator) {
      case Operator.EQUALS:
        return relevantStamps.some((stamp: any) => stamp.value === condition.value);
      
      case Operator.GREATER_THAN:
        return relevantStamps.some((stamp: any) => {
          const stampValue = parseFloat(stamp.value) || 0;
          const conditionValue = parseFloat(condition.value) || 0;
          return stampValue > conditionValue;
        });
      
      case Operator.LESS_THAN:
        return relevantStamps.some((stamp: any) => {
          const stampValue = parseFloat(stamp.value) || 0;
          const conditionValue = parseFloat(condition.value) || 0;
          return stampValue < conditionValue;
        });
      
      case Operator.CONTAINS:
        return relevantStamps.some((stamp: any) => 
          stamp.value.toLowerCase().includes(condition.value.toLowerCase())
        );
      
      case Operator.HAS_ANY:
        return relevantStamps.length > 0;
      
      default:
        return false;
    }
  }

  private evaluateStampCountCondition(condition: Condition, player: any): boolean {
    let relevantStamps = player.stamps;

    // Filter by game if specified
    if (condition.sourceGame) {
      relevantStamps = relevantStamps.filter((stamp: any) => stamp.gameId === condition.sourceGame);
    }

    // Filter by achievement type if specified
    if (condition.target !== '*') {
      relevantStamps = relevantStamps.filter((stamp: any) => stamp.achievementType === condition.target);
    }

    const count = relevantStamps.length;
    const conditionValue = parseInt(condition.value) || 0;

    switch (condition.operator) {
      case Operator.EQUALS:
        return count === conditionValue;
      
      case Operator.GREATER_THAN:
        return count > conditionValue;
      
      case Operator.LESS_THAN:
        return count < conditionValue;
      
      default:
        return false;
    }
  }

  private evaluateGameHistoryCondition(condition: Condition, player: any): boolean {
    const gameHistory = player.gameHistory.find((history: any) => 
      history.gameId === condition.target || condition.target === '*'
    );

    if (!gameHistory) {
      return condition.operator === Operator.EQUALS && condition.value === '0';
    }

    switch (condition.operator) {
      case Operator.HAS_ANY:
        return true; // Player has history with the game
      
      case Operator.GREATER_THAN:
        const conditionValue = parseInt(condition.value) || 0;
        return gameHistory.totalStamps > conditionValue;
      
      default:
        return false;
    }
  }

  private buildWhereClause(filter?: RuleFilter, query?: string): Prisma.RuleWhereInput {
    const where: Prisma.RuleWhereInput = {};

    if (query) {
      where.OR = [
        { ruleId: { contains: query, mode: 'insensitive' } },
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { gameId: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (filter?.ruleId) {
      where.ruleId = this.buildStringFilter(filter.ruleId);
    }

    if (filter?.gameId) {
      where.gameId = this.buildStringFilter(filter.gameId);
    }

    if (filter?.name) {
      where.name = this.buildStringFilter(filter.name);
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

  private buildOrderByClause(sort?: RuleSort): Prisma.RuleOrderByWithRelationInput[] {
    const orderBy: Prisma.RuleOrderByWithRelationInput[] = [];

    if (sort?.name) {
      orderBy.push({ name: sort.name });
    }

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