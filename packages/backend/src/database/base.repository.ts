import { PrismaService } from './prisma.service';
import { Logger } from '@nestjs/common';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
    nextCursor?: string;
    prevCursor?: string;
  };
}

export abstract class BaseRepository<T> {
  protected readonly logger: Logger;

  constructor(
    protected readonly prisma: PrismaService,
    protected readonly modelName: string,
  ) {
    this.logger = new Logger(`${this.constructor.name}`);
  }

  protected async paginate<TModel>(
    model: any,
    options: PaginationOptions & {
      where?: any;
      orderBy?: any;
      include?: any;
      select?: any;
    } = {},
  ): Promise<PaginationResult<TModel>> {
    const {
      page = 1,
      limit = 20,
      cursor,
      where,
      orderBy,
      include,
      select,
    } = options;

    // Ensure reasonable limits
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const safePage = Math.max(page, 1);

    try {
      // Get total count for pagination metadata
      const total = await model.count({ where });

      // Calculate pagination
      const totalPages = Math.ceil(total / safeLimit);
      const skip = (safePage - 1) * safeLimit;

      // Build query options
      const queryOptions: any = {
        where,
        orderBy,
        include,
        select,
        take: safeLimit,
        skip: cursor ? undefined : skip,
      };

      // Add cursor pagination if provided
      if (cursor) {
        queryOptions.cursor = { id: cursor };
        queryOptions.skip = 1; // Skip the cursor item
      }

      // Execute query
      const data = await model.findMany(queryOptions);

      // Calculate next/prev cursors
      const nextCursor = data.length === safeLimit ? data[data.length - 1]?.id : undefined;
      const prevCursor = skip > 0 ? data[0]?.id : undefined;

      return {
        data,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages,
          hasNext: safePage < totalPages,
          hasPrev: safePage > 1,
          nextCursor,
          prevCursor,
        },
      };
    } catch (error) {
      this.logger.error(`Pagination failed for ${this.modelName}:`, error);
      throw error;
    }
  }

  protected async executeWithRetry<TResult>(
    operation: () => Promise<TResult>,
    maxRetries: number = 3,
    backoffMs: number = 100,
  ): Promise<TResult> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `${this.modelName} operation attempt ${attempt} failed:`,
          error,
        );

        if (attempt === maxRetries) {
          break;
        }

        // Exponential backoff
        await new Promise(resolve =>
          setTimeout(resolve, backoffMs * Math.pow(2, attempt - 1)),
        );
      }
    }

    throw lastError!;
  }

  protected logOperation(operation: string, data?: any) {
    if (process.env.NODE_ENV === 'development') {
      this.logger.debug(`${this.modelName} ${operation}`, data);
    }
  }
}