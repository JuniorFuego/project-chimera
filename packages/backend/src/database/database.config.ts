import { Injectable } from '@nestjs/common';

export interface DatabaseConfig {
  url: string;
  pool: {
    min: number;
    max: number;
    idleTimeout: number;
    connectionTimeout: number;
  };
  logging: {
    enabled: boolean;
    level: 'query' | 'info' | 'warn' | 'error';
  };
  ssl: {
    enabled: boolean;
    rejectUnauthorized: boolean;
  };
}

@Injectable()
export class DatabaseConfigService {
  private readonly config: DatabaseConfig;

  constructor() {
    this.config = this.loadConfig();
  }

  getConfig(): DatabaseConfig {
    return this.config;
  }

  private loadConfig(): DatabaseConfig {
    const isProduction = process.env.NODE_ENV === 'production';
    
    return {
      url: this.getDatabaseUrl(),
      pool: {
        min: parseInt(process.env.DATABASE_POOL_MIN || '2', 10),
        max: parseInt(process.env.DATABASE_POOL_MAX || (isProduction ? '20' : '10'), 10),
        idleTimeout: parseInt(process.env.DATABASE_POOL_IDLE_TIMEOUT || '30000', 10),
        connectionTimeout: parseInt(process.env.DATABASE_POOL_CONNECTION_TIMEOUT || '5000', 10),
      },
      logging: {
        enabled: process.env.DATABASE_LOGGING !== 'false',
        level: (process.env.DATABASE_LOG_LEVEL as any) || (isProduction ? 'error' : 'query'),
      },
      ssl: {
        enabled: process.env.DATABASE_SSL === 'true' || isProduction,
        rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false',
      },
    };
  }

  private getDatabaseUrl(): string {
    const url = process.env.DATABASE_URL;
    
    if (!url) {
      throw new Error('DATABASE_URL environment variable is required');
    }

    // Add SSL parameters for production
    if (this.config?.ssl?.enabled && !url.includes('sslmode=')) {
      const separator = url.includes('?') ? '&' : '?';
      const sslMode = this.config.ssl.rejectUnauthorized ? 'require' : 'prefer';
      return `${url}${separator}sslmode=${sslMode}`;
    }

    return url;
  }

  // Connection string for Prisma with pool settings
  getPrismaUrl(): string {
    const baseUrl = this.getDatabaseUrl();
    const { pool } = this.config;
    
    // Add connection pool parameters
    const separator = baseUrl.includes('?') ? '&' : '?';
    const poolParams = [
      `connection_limit=${pool.max}`,
      `pool_timeout=${Math.floor(pool.connectionTimeout / 1000)}`,
    ].join('&');
    
    return `${baseUrl}${separator}${poolParams}`;
  }

  // Validate configuration
  validate(): void {
    const { pool } = this.config;
    
    if (pool.min < 0 || pool.max < pool.min) {
      throw new Error('Invalid database pool configuration');
    }
    
    if (pool.connectionTimeout < 1000) {
      throw new Error('Database connection timeout must be at least 1000ms');
    }
    
    if (pool.idleTimeout < 5000) {
      throw new Error('Database idle timeout must be at least 5000ms');
    }
  }
}