# Project Chimera Development Makefile

.PHONY: install build test lint clean dev contracts

# Install all dependencies
install:
	npm install
	cd packages/contracts && cargo fetch

# Build all packages
build: build-types build-contracts build-packages

build-types:
	npm run build -w @chimera/shared-types

build-contracts:
	cd packages/contracts && cargo build --release

build-packages:
	npm run build -w @chimera/backend
	npm run build -w @chimera/frontend  
	npm run build -w @chimera/sdk

# Run all tests
test: test-contracts test-packages

test-contracts:
	cd packages/contracts && cargo test

test-packages:
	npm run test

# Lint all code
lint:
	npm run lint
	cd packages/contracts && cargo clippy -- -D warnings

# Clean build artifacts
clean:
	npm run clean
	cd packages/contracts && cargo clean

# Start development servers
dev:
	npm run dev

# Generate contract schemas
schemas:
	cd packages/contracts/chimera-id && cargo schema
	cd packages/contracts/chimera-registry && cargo schema  
	cd packages/contracts/c-script-engine && cargo schema

# Format code
format:
	npm run format --if-present
	cd packages/contracts && cargo fmt

# Check everything
check: lint test

# Setup development environment
setup: install build

# Help
help:
	@echo "Available commands:"
	@echo "  install  - Install all dependencies"
	@echo "  build    - Build all packages"
	@echo "  test     - Run all tests"
	@echo "  lint     - Lint all code"
	@echo "  clean    - Clean build artifacts"
	@echo "  dev      - Start development servers"
	@echo "  schemas  - Generate contract schemas"
	@echo "  format   - Format all code"
	@echo "  check    - Run lint and test"
	@echo "  setup    - Setup development environment"