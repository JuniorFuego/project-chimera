use cosmwasm_std::StdError;
use thiserror::Error;

/// Main error type for all Chimera contracts
#[derive(Error, Debug, PartialEq)]
pub enum ChimeraError {
    #[error("{0}")]
    Std(#[from] StdError),

    // Authorization errors
    #[error("Unauthorized: only whitelisted contracts can perform this action")]
    Unauthorized,

    #[error("Admin only: this action requires admin privileges")]
    AdminOnly,

    #[error("Contract not whitelisted: {contract_address}")]
    ContractNotWhitelisted { contract_address: String },

    // Game-related errors
    #[error("Game not found: {game_id}")]
    GameNotFound { game_id: String },

    #[error("Game already registered: {game_id}")]
    GameAlreadyRegistered { game_id: String },

    #[error("Game is inactive: {game_id}")]
    GameInactive { game_id: String },

    #[error("Invalid game ID: {reason}")]
    InvalidGameId { reason: String },

    // Player/Passport errors
    #[error("Player not found: {player}")]
    PlayerNotFound { player: String },

    #[error("Passport already exists for player: {player}")]
    PassportAlreadyExists { player: String },

    #[error("Invalid passport data: {reason}")]
    InvalidPassportData { reason: String },

    // Stamp-related errors
    #[error("Invalid stamp data: {reason}")]
    InvalidStampData { reason: String },

    #[error("Stamp already exists: {game_id}/{achievement_type}/{value}")]
    StampAlreadyExists {
        game_id: String,
        achievement_type: String,
        value: String,
    },

    #[error("Invalid timestamp: {timestamp}")]
    InvalidTimestamp { timestamp: u64 },

    // Asset schema errors
    #[error("Asset schema not found: {game_id}/{asset_type}")]
    AssetSchemaNotFound {
        game_id: String,
        asset_type: String,
    },

    #[error("Asset schema already registered: {game_id}/{asset_type}")]
    AssetSchemaAlreadyRegistered {
        game_id: String,
        asset_type: String,
    },

    #[error("Invalid asset schema: {reason}")]
    InvalidAssetSchema { reason: String },

    #[error("Invalid trait definition: {trait_name} - {reason}")]
    InvalidTraitDefinition {
        trait_name: String,
        reason: String,
    },

    // Rule engine errors
    #[error("Rule not found: {rule_id}")]
    RuleNotFound { rule_id: String },

    #[error("Rule already exists: {rule_id}")]
    RuleAlreadyExists { rule_id: String },

    #[error("Rule is inactive: {rule_id}")]
    RuleInactive { rule_id: String },

    #[error("Rule already active: {rule_id}")]
    RuleAlreadyActive { rule_id: String },

    #[error("Rule already inactive: {rule_id}")]
    RuleAlreadyInactive { rule_id: String },

    #[error("Empty conditions: at least one condition is required")]
    EmptyConditions,

    #[error("Rule evaluation failed: {rule_id} - {reason}")]
    RuleEvaluationFailed { rule_id: String, reason: String },

    #[error("Invalid rule: {reason}")]
    InvalidRule { reason: String },

    #[error("Invalid condition: {reason}")]
    InvalidCondition { reason: String },

    #[error("Too many conditions: maximum {max} allowed")]
    TooManyConditions { max: u32 },

    // Validation errors
    #[error("Invalid address: {address}")]
    InvalidAddress { address: String },

    #[error("Invalid string length: {field} must be between {min} and {max} characters")]
    InvalidStringLength {
        field: String,
        min: usize,
        max: usize,
    },

    #[error("Invalid value: {field} - {reason}")]
    InvalidValue { field: String, reason: String },

    #[error("Missing required field: {field}")]
    MissingRequiredField { field: String },

    // Contract state errors
    #[error("Contract not initialized")]
    ContractNotInitialized,

    #[error("Contract already initialized")]
    ContractAlreadyInitialized,

    #[error("Invalid contract state: {reason}")]
    InvalidContractState { reason: String },

    // IBC and cross-contract errors
    #[error("IBC query failed: {reason}")]
    IbcQueryFailed { reason: String },

    #[error("Cross-contract call failed: {contract} - {reason}")]
    CrossContractCallFailed { contract: String, reason: String },

    #[error("Invalid IBC message: {reason}")]
    InvalidIbcMessage { reason: String },

    #[error("IBC timeout: query to {contract} timed out after {timeout_seconds}s")]
    IbcTimeout { contract: String, timeout_seconds: u64 },

    #[error("IBC channel not found: {channel_id}")]
    IbcChannelNotFound { channel_id: String },

    #[error("IBC packet acknowledgment failed: {reason}")]
    IbcAckFailed { reason: String },

    #[error("Cross-contract query timeout: {contract}")]
    CrossContractQueryTimeout { contract: String },

    // Pagination errors
    #[error("Invalid pagination parameters: {reason}")]
    InvalidPagination { reason: String },

    #[error("Pagination limit exceeded: maximum {max} allowed")]
    PaginationLimitExceeded { max: u32 },

    // Fee and payment errors
    #[error("Insufficient fee: required {required}, provided {provided}")]
    InsufficientFee { required: String, provided: String },

    #[error("Invalid fee denomination: expected {expected}, got {actual}")]
    InvalidFeeDenomination { expected: String, actual: String },

    // Serialization errors
    #[error("Serialization failed: {reason}")]
    SerializationFailed { reason: String },

    #[error("Deserialization failed: {reason}")]
    DeserializationFailed { reason: String },

    // Generic errors
    #[error("Operation not supported: {operation}")]
    OperationNotSupported { operation: String },

    #[error("Internal error: {reason}")]
    InternalError { reason: String },

    #[error("Configuration error: {reason}")]
    ConfigurationError { reason: String },
}

/// Result type alias for Chimera contracts
pub type ChimeraResult<T> = Result<T, ChimeraError>;

/// Contract-specific error types
#[derive(Error, Debug, PartialEq)]
pub enum ChimeraIdError {
    #[error(transparent)]
    Chimera(#[from] ChimeraError),

    #[error("SBT transfer not allowed: passports are non-transferable")]
    SbtTransferNotAllowed,

    #[error("Passport minting failed: {reason}")]
    PassportMintingFailed { reason: String },
}

#[derive(Error, Debug, PartialEq)]
pub enum ChimeraRegistryError {
    #[error(transparent)]
    Chimera(#[from] ChimeraError),

    #[error("Registration quota exceeded: {current}/{max}")]
    RegistrationQuotaExceeded { current: u32, max: u32 },

    #[error("Schema version conflict: expected {expected}, got {actual}")]
    SchemaVersionConflict { expected: u32, actual: u32 },
}

#[derive(Error, Debug, PartialEq)]
pub enum CScriptEngineError {
    #[error(transparent)]
    Chimera(#[from] ChimeraError),

    #[error("Condition evaluation timeout: {rule_id}")]
    ConditionEvaluationTimeout { rule_id: String },

    #[error("Circular rule dependency detected: {rule_ids:?}")]
    CircularRuleDependency { rule_ids: Vec<String> },

    #[error("Rule complexity exceeded: {rule_id}")]
    RuleComplexityExceeded { rule_id: String },

    #[error("Too many conditions: maximum {max} allowed, provided {provided}")]
    TooManyConditions { max: u32, provided: u32 },

    #[error("Rule already exists: {rule_id}")]
    RuleAlreadyExists { rule_id: String },

    #[error("Rule already active: {rule_id}")]
    RuleAlreadyActive { rule_id: String },

    #[error("Rule already inactive: {rule_id}")]
    RuleAlreadyInactive { rule_id: String },

    #[error("Empty conditions: at least one condition is required")]
    EmptyConditions,

    #[error("Invalid condition: {reason}")]
    InvalidCondition { reason: String },

    #[error("Unauthorized")]
    Unauthorized,
}