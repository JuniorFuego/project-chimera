# Project Chimera

Web3 gaming interoperability platform built on Saga's Chainlet architecture.

## Overview

Project Chimera is a groundbreaking Web3 gaming interoperability platform that serves as the foundational social and interoperability layer for the next generation of the internet. The platform addresses the critical problem of digital feudalism by creating a hub-and-spoke architecture on Saga that connects isolated gaming experiences through a universal identity and asset system.

## Architecture

This monorepo contains:

- **packages/contracts**: CosmWasm smart contracts (Rust)
  - `chimera-id`: Player passport SBT contract
  - `chimera-registry`: Game and asset schema registry
  - `c-script-engine`: Cross-game rules engine
- **packages/backend**: NestJS indexer service and GraphQL API
- **packages/frontend**: Next.js web portal
- **packages/sdk**: TypeScript SDK for game developers
- **packages/shared-types**: Shared TypeScript types and interfaces

## Development Setup

### Prerequisites

- Node.js 18+
- Rust 1.70+
- Docker (for local blockchain testing)

### Installation

```bash
# Install dependencies
npm install

# Build shared types first
npm run build -w @chimera/shared-types

# Build all packages
npm run build
```

### Development

```bash
# Start development servers
npm run dev

# Run tests
npm run test

# Lint code
npm run lint
```

### Smart Contract Development

```bash
# Navigate to contracts directory
cd packages/contracts

# Run contract tests
cargo test

# Build contracts
cargo build

# Generate schemas
cargo schema
```

## Testing

- **Smart Contracts**: `cargo test` (unit tests)
- **Backend**: Jest (unit and integration tests)
- **Frontend**: Jest + Playwright (unit and e2e tests)
- **SDK**: Jest (unit and integration tests)

## License

MIT License - see LICENSE file for details.