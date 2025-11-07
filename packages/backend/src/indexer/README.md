# Chimera Indexer Service

The Chimera Indexer Service is a comprehensive blockchain event indexing system that monitors smart contract events from the Chimera Protocol and populates a PostgreSQL database for fast querying.

## Architecture

The indexer consists of several key components:

### 1. BlockchainClientService
- Connects to Cosmos blockchain via RPC and WebSocket
- Monitors new blocks and extracts relevant contract events
- Handles reconnection and error recovery
- Parses Chimera-specific events from contract logs

### 2. EventProcessorService
- Processes blockchain events and updates the database
- Handles different event types (stamp_added, game_registered, etc.)
- Ensures data consistency with database transactions
- Provides retry mechanisms for failed processing

### 3. EventQueueService
- Manages event processing queue using Bull/Redis
- Implements retry logic with exponential backoff
- Handles batch processing for historical sync
- Provides priority queuing for critical events

### 4. IndexerService
- Orchestrates the entire indexing process
- Manages real-time and historical synchronization
- Provides monitoring and control APIs
- Handles system configuration and state management

## Event Types

The indexer processes the following blockchain events:

### StampAddedEvent
Triggered when a player earns an achievement in a game:
```typescript
{
  type: 'stamp_added',
  player: 'cosmos1...',
  game_id: 'game_name',
  achievement_type: 'level_reached',
  value: '10',
  metadata: 'Optional metadata',
  timestamp: 1234567890,
  blockHeight: 100n,
  txHash: 'tx_hash'
}
```

### GameRegisteredEvent
Triggered when a new game is registered:
```typescript
{
  type: 'game_registered',
  game_id: 'new_game',
  contract_address: 'cosmos1...',
  metadata: {
    name: 'Game Name',
    description: 'Game description'
  },
  blockHeight: 101n,
  txHash: 'tx_hash'
}
```

### AssetSchemaRegisteredEvent
Triggered when a game registers asset schemas:
```typescript
{
  type: 'asset_schema_registered',
  game_id: 'game_name',
  asset_type: 'weapon',
  schema: {
    traits: [...],
    rarity_levels: [...],
    categories: [...]
  },
  blockHeight: 102n,
  txHash: 'tx_hash'
}
```

### RuleCreatedEvent
Triggered when C-Script rules are created:
```typescript
{
  type: 'rule_created',
  rule_id: 'rule_1',
  game_id: 'game_name',
  conditions: [...],
  description: 'Rule description',
  blockHeight: 103n,
  txHash: 'tx_hash'
}
```

## Configuration

The indexer is configured via environment variables:

```env
# Blockchain Configuration
BLOCKCHAIN_RPC_ENDPOINT=http://localhost:26657
BLOCKCHAIN_WS_ENDPOINT=ws://localhost:26657/websocket

# Smart Contract Addresses
CHIMERA_ID_CONTRACT=cosmos1...
CHIMERA_REGISTRY_CONTRACT=cosmos1...
C_SCRIPT_ENGINE_CONTRACT=cosmos1...

# Indexer Configuration
START_BLOCK=1
SYNC_BATCH_SIZE=100
SYNC_INTERVAL=30000
ENABLE_REALTIME_SYNC=true
ENABLE_HISTORICAL_SYNC=true

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

## API Endpoints

The indexer provides REST endpoints for monitoring and control:

### GET /indexer/status
Returns comprehensive indexer status including:
- Running state
- Last synced block
- Queue statistics
- Processing statistics
- Blockchain connection status

### GET /indexer/health
Returns health check information for monitoring systems.

### POST /indexer/pause
Pauses the indexer and event processing.

### POST /indexer/resume
Resumes the indexer and event processing.

### POST /indexer/sync
Forces a manual synchronization with the blockchain.

### POST /indexer/retry-failed
Retries all failed events in the queue and database.

### PUT /indexer/reset?fromBlock=123
Resets the indexer to start from a specific block.

### DELETE /indexer/queue
Clears all pending events from the queue.

## Error Handling

The indexer implements comprehensive error handling:

1. **Connection Errors**: Automatic reconnection with exponential backoff
2. **Processing Errors**: Retry mechanism with configurable attempts
3. **Data Integrity**: Database transactions ensure consistency
4. **Dead Letter Queue**: Permanently failed events are logged for manual review

## Monitoring

The indexer provides detailed metrics and logging:

- Event processing rates and success/failure counts
- Queue depth and processing times
- Blockchain connection status
- Database health and performance metrics

## Testing

The indexer includes comprehensive test coverage:

- Unit tests for individual services
- Integration tests for end-to-end workflows
- Mock implementations for external dependencies
- Performance tests for high-load scenarios

Run tests with:
```bash
npm test -- --testPathPattern=indexer
```

## Development

To run the indexer in development mode:

1. Start required services (PostgreSQL, Redis)
2. Configure environment variables
3. Run database migrations: `npm run db:migrate`
4. Start the service: `npm run start:dev`

The indexer will automatically begin monitoring the blockchain and processing events.