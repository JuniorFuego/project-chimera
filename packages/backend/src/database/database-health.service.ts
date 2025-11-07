import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from './prisma.service';

export interface DatabaseHealthStatus {
  status: 'healthy' | 'unhealthy';
  latency?: number;
  error?: string;
  details: {
    connection: boolean;
    migrations: boolean;
    tables: string[];
  };
}

@Injectable()
export class DatabaseHealthService {
  private readonly logger = new Logger(DatabaseHealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async checkHealth(): Promise<DatabaseHealthStatus> {
    const startTime = Date.now();
    
    try {
      // Test basic connection
      const connectionTest = await this.testConnection();
      if (!connectionTest) {
        return {
          status: 'unhealthy',
          error: 'Database connection failed',
          details: {
            connection: false,
            migrations: false,
            tables: [],
          },
        };
      }

      // Check migrations status
      const migrationsTest = await this.checkMigrations();
      
      // Get table list
      const tables = await this.getTables();
      
      const latency = Date.now() - startTime;

      return {
        status: 'healthy',
        latency,
        details: {
          connection: true,
          migrations: migrationsTest,
          tables,
        },
      };

    } catch (error) {
      this.logger.error('Database health check failed:', error);
      
      return {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        details: {
          connection: false,
          migrations: false,
          tables: [],
        },
      };
    }
  }

  private async testConnection(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  private async checkMigrations(): Promise<boolean> {
    try {
      // Check if _prisma_migrations table exists and has records
      const migrations = await this.prisma.$queryRaw`
        SELECT COUNT(*) as count 
        FROM _prisma_migrations 
        WHERE finished_at IS NOT NULL
      `;
      
      return Array.isArray(migrations) && migrations.length > 0;
    } catch {
      return false;
    }
  }

  private async getTables(): Promise<string[]> {
    try {
      const result = await this.prisma.$queryRaw<Array<{ table_name: string }>>`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `;
      
      return result.map(row => row.table_name);
    } catch {
      return [];
    }
  }

  async getConnectionStats() {
    try {
      const stats = await this.prisma.$queryRaw`
        SELECT 
          count(*) as total_connections,
          count(*) FILTER (WHERE state = 'active') as active_connections,
          count(*) FILTER (WHERE state = 'idle') as idle_connections
        FROM pg_stat_activity 
        WHERE datname = current_database()
      `;
      
      return stats;
    } catch (error) {
      this.logger.error('Failed to get connection stats:', error);
      return null;
    }
  }
}