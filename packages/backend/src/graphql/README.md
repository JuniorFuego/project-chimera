# Chimera GraphQL API

This directory contains the complete GraphQL API implementation for Project Chimera, providing a comprehensive interface for querying and managing player passports, games, achievements, rules, and asset schemas.

## Architecture

The GraphQL API is built using NestJS with Apollo Server and follows a modular architecture:

```
src/graphql/
├── common/           # Shared utilities and services
│   ├── cache.service.ts      # Redis caching service
│   ├── filter.dto.ts         # Common filter types
│   ├── pagination.dto.ts     # Pagination utilities
│   └── sort.dto.ts          # Sorting enums
├── player/           # Player passport management
├── game/            # Game and game history management
├── stamp/           # Achievement stamp management
├── rule/            # C-Script rule engine
├── asset-schema/    # Asset schema management
└── __tests__/       # Comprehensive test suite
```

## Features

### 🚀 Core Functionality

- **Player Passport System**: Complete player identity and achievement management
- **Game Registry**: Game registration and metadata management
- **Achievement Stamps**: Cross-game achievement tracking
- **Rule Engine**: C-Script rule evaluation for cross-game interactions
- **Asset Schemas**: Universal asset trait definitions

### ⚡ Performance Features

- **Redis Caching**: Intelligent caching with automatic invalidation
- **Cursor-based Pagination**: Efficient pagination for large datasets
- **Query Optimization**: Optimized database queries with proper indexing
- **Connection Pooling**: Database connection management
- **Response Caching**: GraphQL response caching for frequently accessed data

### 🔍 Advanced Querying

- **Complex Filtering**: Advanced filtering capabilities for all entities
- **Flexible Sorting**: Multi-field sorting with customizable order
- **Full-text Search**: Search across multiple fields
- **Relationship Loading**: Efficient loading of related data
- **Aggregation Queries**: Statistical queries for analytics

## API Overview

### Player Queries

```graphql
# Get player by ID
query GetPlayer($id: String!) {
  player(id: $id) {
    id
    passportId
    stamps {
      achievementType
      value
      timestamp
      game {
        name
      }
    }
    stats {
      totalAchievements
      gamesPlayed
      rarityBreakdown {
        legendary
        epic
        rare
        common
      }
    }
  }
}

# Search players with pagination
query SearchPlayers($criteria: PlayerSearchInput!, $pagination: PaginationInput) {
  players(search: $criteria, pagination: $pagination) {
    edges {
      node {
        id
        passportId
        stats {
          totalAchievements
        }
      }
      cursor
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
    }
    totalCount
  }
}
```

### Game Queries

```graphql
# Get game with related data
query GetGame($gameId: String!) {
  gameByGameId(gameId: $gameId) {
    gameId
    name
    active
    totalPlayers
    totalStamps
    stamps(limit: 10) {
      achievementType
      value
      player {
        passportId
      }
    }
    assetSchemas {
      assetType
      schema {
        name
        traitType
        universal
      }
    }
    rules {
      ruleId
      name
      conditions {
        conditionType
        target
        operator
        value
      }
    }
  }
}
```

### Rule Evaluation

```graphql
# Evaluate rule for player
query EvaluateRule($ruleId: String!, $playerId: String!) {
  evaluateRule(input: { ruleId: $ruleId, playerId: $playerId }) {
    result
    error
    evaluatedAt
  }
}

# Simple boolean evaluation
query EvaluateRuleSimple($ruleId: String!, $playerId: String!) {
  evaluateRuleSimple(ruleId: $ruleId, playerId: $playerId)
}
```

### Asset Schema Queries

```graphql
# Get universal traits
query GetUniversalTraits {
  universalTraits {
    name
    traitType
    description
    possibleValues
  }
}

# Get asset schema for game
query GetAssetSchema($gameId: String!, $assetType: String!) {
  assetSchemaByGameAndType(gameId: $gameId, assetType: $assetType) {
    schema {
      name
      traitType
      universal
    }
    rarityLevels
    categories
  }
}
```

## Caching Strategy

The API implements a comprehensive caching strategy using Redis:

### Cache Keys

- `player:{playerId}` - Complete player data (5 min TTL)
- `player_stats:{playerId}` - Player statistics (10 min TTL)
- `game:{gameId}` - Game data (15 min TTL)
- `rule_eval:{ruleId}:{playerId}` - Rule evaluation results (5 min TTL)
- `asset_schema:{gameId}:{assetType}` - Asset schemas (30 min TTL)

### Cache Invalidation

Automatic cache invalidation on data updates:

- Player cache invalidated when stamps are added
- Game cache invalidated when game data changes
- Rule evaluation cache cleared when rules are modified
- Asset schema cache cleared when schemas are updated

## Performance Characteristics

### Response Times (Target)

- Simple queries: < 50ms
- Complex queries with joins: < 200ms
- Paginated queries: < 100ms
- Rule evaluation: < 150ms
- Cached queries: < 10ms

### Scalability

- Supports 1000+ concurrent connections
- Handles datasets with 100K+ players
- Efficient pagination for large result sets
- Optimized for read-heavy workloads

## Error Handling

The API provides comprehensive error handling:

```typescript
// GraphQL errors are formatted consistently
{
  "errors": [
    {
      "message": "Player not found",
      "code": "NOT_FOUND",
      "path": ["player"]
    }
  ]
}
```

### Error Types

- `NOT_FOUND` - Resource not found
- `VALIDATION_ERROR` - Input validation failed
- `UNAUTHORIZED` - Authentication required
- `RATE_LIMITED` - Too many requests
- `INTERNAL_ERROR` - Server error

## Testing

Comprehensive test suite covering:

- **Unit Tests**: Individual service methods
- **Integration Tests**: End-to-end GraphQL queries
- **Performance Tests**: Response time and memory usage
- **Load Tests**: Concurrent request handling

Run tests:

```bash
# All GraphQL tests
npm test -- --testPathPattern=graphql

# Specific test suites
npm test -- player.resolver.spec.ts
npm test -- performance.spec.ts

# With coverage
npm test -- --coverage --testPathPattern=graphql
```

## Configuration

### Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/chimera

# Redis Cache
REDIS_URL=redis://localhost:6379

# GraphQL
GRAPHQL_PLAYGROUND=false
GRAPHQL_INTROSPECTION=true
```

### GraphQL Configuration

```typescript
GraphQLModule.forRoot<ApolloDriverConfig>({
  driver: ApolloDriver,
  autoSchemaFile: true,
  sortSchema: true,
  playground: process.env.NODE_ENV === 'development',
  introspection: true,
  cache: 'bounded',
  formatError: (error) => ({
    message: error.message,
    code: error.extensions?.code,
    path: error.path,
  }),
})
```

## Development

### Adding New Queries

1. Create GraphQL model in `*.model.ts`
2. Define DTOs in `*.dto.ts`
3. Implement service methods in `*.service.ts`
4. Create resolver in `*.resolver.ts`
5. Add to module in `*.module.ts`
6. Write tests in `__tests__/`

### Best Practices

- Use DataLoader for N+1 query prevention
- Implement proper pagination for large datasets
- Cache frequently accessed data
- Validate all inputs
- Handle errors gracefully
- Write comprehensive tests
- Document all queries and mutations

## Monitoring

The API includes built-in monitoring:

- Query performance metrics
- Cache hit/miss ratios
- Error rate tracking
- Memory usage monitoring
- Database connection health

## Security

Security measures implemented:

- Input validation and sanitization
- Rate limiting per IP/user
- Query complexity analysis
- Depth limiting for nested queries
- Authentication middleware ready
- SQL injection prevention via Prisma

## Future Enhancements

Planned improvements:

- GraphQL subscriptions for real-time updates
- Advanced analytics queries
- Batch operations for bulk updates
- Enhanced caching strategies
- Query optimization suggestions
- Performance monitoring dashboard