# Database Setup and Management

This document describes the database schema, setup, and management for the Project Chimera backend.

## Overview

The Project Chimera backend uses PostgreSQL as the primary database with Prisma as the ORM. The database stores player passports, game data, achievements (stamps), asset schemas, and cross-game rules.

## Database Schema

### Core Models

- **Player**: Stores player wallet addresses and passport IDs
- **Game**: Registered games in the Chimera ecosystem
- **Stamp**: Achievement records linking players to games
- **AssetSchema**: Game asset type definitions and traits
- **Rule**: C-Script conditional logic rules
- **GameHistory**: Player activity tracking per game
- **BlockchainEvent**: Event log for blockchain synchronization
- **SystemConfig**: Platform configuration and metadata

### Key Features

- **Performance Optimized**: Comprehensive indexing strategy for query patterns
- **Connection Pooling**: Production-ready connection management
- **Health Monitoring**: Database health checks and metrics
- **Transaction Support**: Retry logic and transaction helpers
- **Migration Management**: Versioned schema migrations

## Quick Start

### 1. Environment Setup

Copy the environment template:
```bash
cp .env.example .env
```

Update the `DATABASE_URL` in `.env`:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/chimera_dev?schema=public"
```

### 2. Start Database (Docker)

Start PostgreSQL and Redis using Docker Compose:
```bash
docker-compose up -d postgres redis
```

### 3. Deploy Database

Run the deployment script:
```bash
npm run db:deploy
```

This will:
- Generate Prisma client
- Run migrations
- Seed development data (if database is empty)

### 4. Verify Setup

Check database health:
```bash
npm run test -- --testPathPattern=database.spec.ts
```

## Available Scripts

### Database Management
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Create and apply new migration
- `npm run db:migrate:deploy` - Deploy migrations (production)
- `npm run db:deploy` - Full deployment script
- `npm run db:reset` - Reset database (development only)
- `npm run db:studio` - Open Prisma Studio
- `npm run db:push` - Push schema changes without migration

### Data Management
- `npm run db:seed` - Seed development data
- `npm run db:seed:test` - Seed minimal test data

## Database Configuration

### Connection Pooling

Production connection pool settings:
```env
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=20
DATABASE_POOL_IDLE_TIMEOUT=30000
DATABASE_POOL_CONNECTION_TIMEOUT=5000
```

### SSL Configuration

For production deployments:
```env
DATABASE_SSL=true
DATABASE_SSL_REJECT_UNAUTHORIZED=true
```

## Performance Optimization

### Indexes

The schema includes optimized indexes for:
- Player passport queries
- Game-specific stamp lookups
- Achievement type filtering
- Timestamp-based sorting
- Cross-game rule evaluation

### Query Patterns

Common query patterns are optimized:
- Player passport with stamps: `O(log n)` lookup
- Game leaderboards: Indexed by achievement type
- Cross-game analytics: Composite indexes
- Rule evaluation: Efficient condition matching

## Monitoring and Health

### Health Checks

The `DatabaseHealthService` provides:
- Connection status monitoring
- Migration status verification
- Performance metrics
- Connection pool statistics

### Logging

Database operations are logged with:
- Query execution time
- Error tracking
- Connection events
- Performance warnings

## Migration Strategy

### Development
1. Modify `schema.prisma`
2. Run `npm run db:migrate`
3. Review generated migration
4. Test changes

### Production
1. Review migration in staging
2. Backup production database
3. Run `npm run db:migrate:deploy`
4. Verify deployment

## Backup and Recovery

### Automated Backups
```bash
# Daily backup script (add to cron)
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql
```

### Point-in-Time Recovery
```bash
# Restore from backup
psql $DATABASE_URL < backup_20240831.sql
```

## Troubleshooting

### Common Issues

1. **Connection Refused**
   - Check PostgreSQL is running
   - Verify DATABASE_URL
   - Check firewall settings

2. **Migration Failures**
   - Review migration conflicts
   - Check data constraints
   - Verify permissions

3. **Performance Issues**
   - Check query execution plans
   - Review index usage
   - Monitor connection pool

### Debug Commands

```bash
# Check database connection
npm run db:studio

# View migration status
npx prisma migrate status

# Reset development database
npm run db:reset

# Check logs
docker logs chimera-postgres
```

## Security Considerations

- Use connection pooling to prevent connection exhaustion
- Enable SSL for production connections
- Implement proper access controls
- Regular security updates
- Monitor for suspicious queries
- Backup encryption for sensitive data

## Development Workflow

1. **Schema Changes**: Modify `prisma/schema.prisma`
2. **Generate Migration**: `npm run db:migrate`
3. **Update Seed Data**: Modify `prisma/seed.ts` if needed
4. **Test Changes**: Run database tests
5. **Update Documentation**: Update this README if needed

## Production Deployment

1. **Environment Variables**: Set production DATABASE_URL
2. **SSL Configuration**: Enable SSL settings
3. **Connection Pooling**: Configure appropriate pool sizes
4. **Monitoring**: Set up health checks and alerts
5. **Backups**: Configure automated backup strategy
6. **Deploy**: Run `npm run db:migrate:deploy`

For more detailed information, see the Prisma documentation: https://www.prisma.io/docs/