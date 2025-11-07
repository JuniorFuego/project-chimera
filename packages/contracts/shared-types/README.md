# Chimera Shared Types

This crate provides shared data structures, error types, and utility functions for all Project Chimera smart contracts.

## Overview

The shared types library implements the core data structures and validation logic required by the Chimera ecosystem:

- **ChimeraID Contract**: Player passport SBTs and achievement stamps
- **ChimeraRegistry Contract**: Game registration and asset schema management  
- **C-Script Engine Contract**: Cross-game conditional logic rules

## Core Data Structures

### StampData
Represents a player achievement stamp that gets added to their passport:

```rust
pub struct StampData {
    pub game_id: String,
    pub achievement_type: String,
    pub value: String,
    pub metadata: Option<String>,
    pub timestamp: u64,
}
```

### PassportInfo
Complete player passport information including all stamps:

```rust
pub struct PassportInfo {
    pub player: Addr,
    pub passport_id: String,
    pub stamps: Vec<StampData>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
```

### GameMetadata & GameInfo
Game registration information:

```rust
pub struct GameMetadata {
    pub name: String,
    pub description: String,
    pub version: String,
    pub website: Option<String>,
    pub logo_url: Option<String>,
}

pub struct GameInfo {
    pub game_id: String,
    pub contract_address: Addr,
    pub metadata: GameMetadata,
    pub active: bool,
    pub registered_at: Timestamp,
}
```

### AssetSchema & TraitDefinition
Asset schema definitions for cross-game interoperability:

```rust
pub struct AssetSchema {
    pub traits: Vec<TraitDefinition>,
    pub rarity_levels: Vec<String>,
    pub categories: Vec<String>,
    pub version: u32,
}

pub struct TraitDefinition {
    pub name: String,
    pub trait_type: TraitType,
    pub possible_values: Option<Vec<String>>,
    pub description: String,
    pub universal: bool,
}

pub enum TraitType {
    String,
    Number,
    Boolean,
    Enum,
    Array,
}
```

### Rule & Condition
C-Script rule engine data structures:

```rust
pub struct Rule {
    pub rule_id: String,
    pub game_id: String,
    pub name: String,
    pub description: String,
    pub conditions: Vec<Condition>,
    pub active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct Condition {
    pub condition_type: ConditionType,
    pub target: String,
    pub operator: Operator,
    pub value: String,
    pub source_game: Option<String>,
    pub logical_operator: Option<LogicalOperator>,
}

pub enum ConditionType {
    Achievement,
    AssetTrait,
    StampCount,
    GameHistory,
}

pub enum Operator {
    Equals,
    GreaterThan,
    LessThan,
    Contains,
    HasAny,
    NotEquals,
    GreaterThanOrEqual,
    LessThanOrEqual,
}

pub enum LogicalOperator {
    And,
    Or,
}
```

## Error Handling

### ChimeraError
Main error type with comprehensive error variants:

```rust
pub enum ChimeraError {
    // Authorization errors
    Unauthorized,
    AdminOnly,
    ContractNotWhitelisted { contract_address: String },
    
    // Game-related errors
    GameNotFound { game_id: String },
    GameAlreadyRegistered { game_id: String },
    GameInactive { game_id: String },
    
    // Player/Passport errors
    PlayerNotFound { player: String },
    PassportAlreadyExists { player: String },
    
    // Stamp-related errors
    InvalidStampData { reason: String },
    StampAlreadyExists { game_id: String, achievement_type: String, value: String },
    
    // Asset schema errors
    AssetSchemaNotFound { game_id: String, asset_type: String },
    InvalidAssetSchema { reason: String },
    
    // Rule engine errors
    RuleNotFound { rule_id: String },
    RuleEvaluationFailed { rule_id: String, reason: String },
    
    // Validation errors
    InvalidAddress { address: String },
    InvalidStringLength { field: String, min: usize, max: usize },
    
    // And many more...
}
```

### Contract-Specific Errors
Each contract has its own specialized error type:

- `ChimeraIdError`: SBT-specific errors
- `ChimeraRegistryError`: Registration and schema errors  
- `CScriptEngineError`: Rule evaluation errors

## Validation Utilities

The `validation` module provides comprehensive validation functions:

```rust
// Game ID validation
pub fn validate_game_id(game_id: &str) -> ChimeraResult<()>

// Stamp data validation
pub fn validate_stamp_data(stamp: &StampData) -> ChimeraResult<()>

// Game metadata validation
pub fn validate_game_metadata(metadata: &GameMetadata) -> ChimeraResult<()>

// Asset schema validation
pub fn validate_asset_schema(schema: &AssetSchema) -> ChimeraResult<()>

// Condition validation
pub fn validate_condition(condition: &Condition) -> ChimeraResult<()>

// Address validation
pub fn validate_address(api: &dyn Api, addr: &str) -> ChimeraResult<Addr>

// Pagination validation
pub fn validate_pagination(start_after: &Option<String>, limit: &Option<u32>) -> ChimeraResult<()>
```

## Transformation Utilities

The `transform` module provides data transformation functions:

```rust
// Timestamp conversion
pub fn u64_to_timestamp(timestamp: u64) -> Timestamp
pub fn timestamp_to_u64(timestamp: Timestamp) -> u64

// String normalization
pub fn normalize_string(input: &str) -> String
pub fn sanitize_metadata(metadata: &str) -> String

// Key generation
pub fn generate_stamp_key(stamp: &StampData) -> String
pub fn generate_asset_schema_key(game_id: &str, asset_type: &str) -> String
```

## Serialization Utilities

Safe serialization/deserialization with proper error handling:

```rust
// Safe serialization
pub fn safe_serialize<T: Serialize>(data: &T) -> ChimeraResult<Binary>

// Safe deserialization  
pub fn safe_deserialize<T: for<'de> Deserialize<'de>>(data: &Binary) -> ChimeraResult<T>
```

## Constants

Validation limits and constants:

```rust
pub const MAX_GAME_ID_LENGTH: usize = 64;
pub const MAX_RULE_ID_LENGTH: usize = 128;
pub const MAX_ACHIEVEMENT_TYPE_LENGTH: usize = 128;
pub const MAX_STAMP_VALUE_LENGTH: usize = 256;
pub const MAX_STAMP_METADATA_LENGTH: usize = 1024;
pub const MAX_TRAITS_PER_SCHEMA: usize = 50;
pub const MAX_CONDITIONS_PER_RULE: u32 = 20;
pub const MAX_PAGINATION_LIMIT: u32 = 100;
```

## Usage in Contracts

Add to your contract's `Cargo.toml`:

```toml
[dependencies]
chimera-shared-types = { path = "../shared-types" }
```

Import in your contract:

```rust
use chimera_shared_types::{
    ChimeraError, ChimeraResult,
    StampData, GameInfo, AssetSchema, Rule,
    validation, transform, serialization
};
```

## Testing

The crate includes comprehensive unit tests covering:

- Serialization/deserialization of all data structures
- Validation function behavior (success and failure cases)
- Transformation utilities
- Error type functionality

Run tests with:

```bash
cargo test
```

## Requirements Addressed

This implementation addresses the following requirements from the Project Chimera specification:

- **Requirement 1.1**: Core passport and stamp data structures
- **Requirement 2.2**: Asset schema definitions and trait management
- **Requirement 3.1**: Rule engine condition and evaluation structures
- **Requirement 10.1**: Comprehensive security validation and error handling

## Design Principles

1. **Type Safety**: All data structures use strong typing with validation
2. **Error Handling**: Comprehensive error types with descriptive messages
3. **Validation**: Input validation at multiple levels with clear error reporting
4. **Serialization**: Safe binary serialization with error handling
5. **Modularity**: Clean separation of concerns across modules
6. **Testing**: Extensive unit test coverage for all functionality
7. **Documentation**: Clear documentation with examples

This shared types library provides the foundation for all Chimera smart contracts, ensuring consistency, type safety, and proper error handling across the entire ecosystem.