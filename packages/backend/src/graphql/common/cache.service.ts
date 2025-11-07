import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private redis: Redis | null = null;
  private readonly defaultTTL = 300; // 5 minutes

  constructor(private readonly configService: ConfigService) {
    this.initializeRedis();
  }

  private initializeRedis() {
    const redisUrl = this.configService.get<string>('REDIS_URL');
    
    if (redisUrl) {
      try {
        this.redis = new Redis(redisUrl, {
          retryDelayOnFailover: 100,
          maxRetriesPerRequest: 3,
          lazyConnect: true,
        });

        this.redis.on('connect', () => {
          this.logger.log('Connected to Redis');
        });

        this.redis.on('error', (error) => {
          this.logger.error('Redis connection error:', error);
          this.redis = null;
        });
      } catch (error) {
        this.logger.warn('Failed to initialize Redis:', error);
        this.redis = null;
      }
    } else {
      this.logger.warn('Redis URL not configured, caching disabled');
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.redis) {
      return null;
    }

    try {
      const value = await this.redis.get(key);
      if (value) {
        return JSON.parse(value);
      }
    } catch (error) {
      this.logger.error(`Cache get error for key ${key}:`, error);
    }

    return null;
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.redis) {
      return;
    }

    try {
      const serialized = JSON.stringify(value);
      const expiration = ttl || this.defaultTTL;
      await this.redis.setex(key, expiration, serialized);
    } catch (error) {
      this.logger.error(`Cache set error for key ${key}:`, error);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.redis) {
      return;
    }

    try {
      await this.redis.del(key);
    } catch (error) {
      this.logger.error(`Cache delete error for key ${key}:`, error);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    if (!this.redis) {
      return;
    }

    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      this.logger.error(`Cache delete pattern error for pattern ${pattern}:`, error);
    }
  }

  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    if (!this.redis || keys.length === 0) {
      return keys.map(() => null);
    }

    try {
      const values = await this.redis.mget(...keys);
      return values.map(value => {
        if (value) {
          try {
            return JSON.parse(value);
          } catch {
            return null;
          }
        }
        return null;
      });
    } catch (error) {
      this.logger.error(`Cache mget error for keys ${keys.join(', ')}:`, error);
      return keys.map(() => null);
    }
  }

  async mset(keyValuePairs: Array<{ key: string; value: any; ttl?: number }>): Promise<void> {
    if (!this.redis || keyValuePairs.length === 0) {
      return;
    }

    try {
      const pipeline = this.redis.pipeline();
      
      keyValuePairs.forEach(({ key, value, ttl }) => {
        const serialized = JSON.stringify(value);
        const expiration = ttl || this.defaultTTL;
        pipeline.setex(key, expiration, serialized);
      });

      await pipeline.exec();
    } catch (error) {
      this.logger.error('Cache mset error:', error);
    }
  }

  // Cache key generators
  generatePlayerKey(playerId: string): string {
    return `player:${playerId}`;
  }

  generateGameKey(gameId: string): string {
    return `game:${gameId}`;
  }

  generateStampsKey(playerId: string, gameId?: string): string {
    return gameId ? `stamps:${playerId}:${gameId}` : `stamps:${playerId}`;
  }

  generateRuleKey(ruleId: string): string {
    return `rule:${ruleId}`;
  }

  generateRuleEvaluationKey(ruleId: string, playerId: string): string {
    return `rule_eval:${ruleId}:${playerId}`;
  }

  generateAssetSchemaKey(gameId: string, assetType: string, version?: number): string {
    return version 
      ? `asset_schema:${gameId}:${assetType}:${version}`
      : `asset_schema:${gameId}:${assetType}`;
  }

  generatePlayerStatsKey(playerId: string): string {
    return `player_stats:${playerId}`;
  }

  generateGameStatsKey(gameId: string): string {
    return `game_stats:${gameId}`;
  }

  // Cache invalidation helpers
  async invalidatePlayerCache(playerId: string): Promise<void> {
    await Promise.all([
      this.del(this.generatePlayerKey(playerId)),
      this.del(this.generatePlayerStatsKey(playerId)),
      this.delPattern(`stamps:${playerId}*`),
      this.delPattern(`rule_eval:*:${playerId}`),
    ]);
  }

  async invalidateGameCache(gameId: string): Promise<void> {
    await Promise.all([
      this.del(this.generateGameKey(gameId)),
      this.del(this.generateGameStatsKey(gameId)),
      this.delPattern(`asset_schema:${gameId}*`),
      this.delPattern(`rule:*`), // Rules might reference this game
    ]);
  }

  async invalidateRuleCache(ruleId: string): Promise<void> {
    await Promise.all([
      this.del(this.generateRuleKey(ruleId)),
      this.delPattern(`rule_eval:${ruleId}:*`),
    ]);
  }

  // Health check
  async isHealthy(): Promise<boolean> {
    if (!this.redis) {
      return false;
    }

    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }
}