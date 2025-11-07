use cosmwasm_schema::{cw_serde, QueryResponses};
use cosmwasm_std::{Addr, Timestamp};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

/// Core stamp data structure for player achievements
#[cw_serde]
pub struct StampData {
    pub game_id: String,
    pub achievement_type: String,
    pub value: String,
    pub metadata: Option<String>,
    pub timestamp: u64,
}

/// Player passport information
#[cw_serde]
pub struct PassportInfo {
    pub player: Addr,
    pub passport_id: String,
    pub stamps: Vec<StampData>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// Game metadata for registration
#[cw_serde]
pub struct GameMetadata {
    pub name: String,
    pub description: String,
    pub version: String,
    pub website: Option<String>,
    pub logo_url: Option<String>,
}

/// Game registration information
#[cw_serde]
pub struct GameInfo {
    pub game_id: String,
    pub contract_address: Addr,
    pub metadata: GameMetadata,
    pub active: bool,
    pub registered_at: Timestamp,
}

/// Asset schema definition
#[cw_serde]
pub struct AssetSchema {
    pub traits: Vec<TraitDefinition>,
    pub rarity_levels: Vec<String>,
    pub categories: Vec<String>,
    pub version: u32,
}

/// Trait definition for assets
#[cw_serde]
pub struct TraitDefinition {
    pub name: String,
    pub trait_type: TraitType,
    pub possible_values: Option<Vec<String>>,
    pub description: String,
    pub universal: bool,
}

/// Types of traits that can be defined
#[cw_serde]
pub enum TraitType {
    String,
    Number,
    Boolean,
    Enum,
    Array,
}

/// Asset schema registration information
#[cw_serde]
pub struct AssetSchemaInfo {
    pub game_id: String,
    pub asset_type: String,
    pub schema: AssetSchema,
    pub registered_at: Timestamp,
}

/// Rule definition for C-Script engine
#[cw_serde]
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

/// Condition for rule evaluation
#[cw_serde]
pub struct Condition {
    pub condition_type: ConditionType,
    pub target: String,
    pub operator: Operator,
    pub value: String,
    pub source_game: Option<String>,
    pub logical_operator: Option<LogicalOperator>,
}

/// Types of conditions that can be evaluated
#[cw_serde]
pub enum ConditionType {
    Achievement,
    AssetTrait,
    StampCount,
    GameHistory,
}

/// Comparison operators for conditions
#[cw_serde]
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

/// Logical operators for combining conditions
#[cw_serde]
pub enum LogicalOperator {
    And,
    Or,
}

/// Rule evaluation result
#[cw_serde]
pub struct RuleEvaluationResult {
    pub rule_id: String,
    pub player: Addr,
    pub result: bool,
    pub evaluated_at: Timestamp,
    pub condition_results: Vec<ConditionResult>,
}

/// Individual condition evaluation result
#[cw_serde]
pub struct ConditionResult {
    pub condition_index: u32,
    pub result: bool,
    pub actual_value: Option<String>,
    pub error: Option<String>,
}

/// Configuration for ChimeraID contract
#[cw_serde]
pub struct ChimeraIdConfig {
    pub admin: Addr,
    pub registry_contract: Addr,
    pub passport_name: String,
    pub passport_symbol: String,
}

/// Configuration for ChimeraRegistry contract
#[cw_serde]
pub struct ChimeraRegistryConfig {
    pub admin: Addr,
    pub registration_fee: Option<cosmwasm_std::Coin>,
}

/// Configuration for C-Script Engine contract
#[cw_serde]
pub struct CScriptEngineConfig {
    pub admin: Addr,
    pub max_conditions_per_rule: u32,
    pub rule_creation_fee: Option<cosmwasm_std::Coin>,
    pub chimera_id_contract: Addr,
    pub chimera_registry_contract: Addr,
}

/// Pagination parameters
#[cw_serde]
pub struct PaginationParams {
    pub start_after: Option<String>,
    pub limit: Option<u32>,
}

impl Default for PaginationParams {
    fn default() -> Self {
        Self {
            start_after: None,
            limit: None,
        }
    }
}

/// Pagination response
#[cw_serde]
pub struct PaginationResponse<T> {
    pub items: Vec<T>,
    pub total: Option<u64>,
    pub has_more: bool,
}

/// Player statistics aggregation
#[cw_serde]
pub struct PlayerStats {
    pub total_achievements: u64,
    pub games_played: u64,
    pub rarity_breakdown: RarityBreakdown,
    pub category_breakdown: Vec<CategoryCount>,
    pub first_achievement: Option<Timestamp>,
    pub last_activity: Timestamp,
}

/// Rarity breakdown for player achievements
#[cw_serde]
pub struct RarityBreakdown {
    pub common: u64,
    pub rare: u64,
    pub epic: u64,
    pub legendary: u64,
}

/// Category count for player achievements
#[cw_serde]
pub struct CategoryCount {
    pub category: String,
    pub count: u64,
}

/// Event data structures for contract events
#[cw_serde]
pub struct StampAddedEvent {
    pub player: Addr,
    pub game_id: String,
    pub achievement_type: String,
    pub value: String,
    pub timestamp: u64,
    pub passport_id: String,
}

#[cw_serde]
pub struct GameRegisteredEvent {
    pub game_id: String,
    pub contract_address: Addr,
    pub registered_by: Addr,
    pub metadata: GameMetadata,
}

#[cw_serde]
pub struct AssetSchemaRegisteredEvent {
    pub game_id: String,
    pub asset_type: String,
    pub registered_by: Addr,
    pub schema_version: u32,
}

#[cw_serde]
pub struct RuleCreatedEvent {
    pub rule_id: String,
    pub game_id: String,
    pub created_by: Addr,
    pub conditions_count: u32,
}

#[cw_serde]
pub struct RuleEvaluatedEvent {
    pub rule_id: String,
    pub player: Addr,
    pub result: bool,
    pub evaluated_by: Addr,
    pub evaluation_time_ms: u64,
}

#[cw_serde]
pub struct GameStatusUpdatedEvent {
    pub game_id: String,
    pub active: bool,
    pub updated_by: Addr,
}

#[cw_serde]
pub struct RuleStatusUpdatedEvent {
    pub rule_id: String,
    pub active: bool,
    pub updated_by: Addr,
}

/// Query messages for ChimeraRegistry contract
#[cw_serde]
#[derive(QueryResponses)]
pub enum ChimeraRegistryQueryMsg {
    #[returns(IsGameWhitelistedResponse)]
    IsGameWhitelisted { contract_address: String },
    #[returns(GameInfoResponse)]
    GetGame { game_id: String },
    #[returns(AssetSchemaResponse)]
    GetAssetSchema { game_id: String, asset_type: String },
    #[returns(GamesListResponse)]
    ListGames { 
        pagination: Option<PaginationParams>,
        active_only: Option<bool>,
    },
}

/// Query messages for ChimeraID contract
#[cw_serde]
#[derive(QueryResponses)]
pub enum ChimeraIdQueryMsg {
    #[returns(PassportResponse)]
    GetPassport { player: String },
    #[returns(StampsResponse)]
    GetStamps {
        player: String,
        game_id: Option<String>,
        pagination: Option<PaginationParams>,
    },
    #[returns(ConfigResponse)]
    GetConfig {},
    #[returns(HasPassportResponse)]
    HasPassport { player: String },
    #[returns(PassportStatsResponse)]
    GetPassportStats { player: String },
}

/// Response types for ChimeraID queries
#[cw_serde]
pub struct PassportResponse {
    pub passport: Option<PassportInfo>,
}

#[cw_serde]
pub struct StampsResponse {
    pub stamps: Vec<StampData>,
    pub total: u64,
    pub has_more: bool,
}

#[cw_serde]
pub struct HasPassportResponse {
    pub has_passport: bool,
    pub passport_id: Option<String>,
}

#[cw_serde]
pub struct PassportStatsResponse {
    pub total_stamps: u64,
    pub games_played: u64,
    pub first_stamp: Option<u64>,
    pub last_stamp: Option<u64>,
    pub achievement_types: Vec<String>,
}

/// Response types for ChimeraRegistry queries
#[cw_serde]
pub struct IsGameWhitelistedResponse {
    pub is_whitelisted: bool,
    pub game_id: Option<String>,
}

#[cw_serde]
pub struct GameInfoResponse {
    pub game: Option<GameInfo>,
}

#[cw_serde]
pub struct AssetSchemaResponse {
    pub schema: Option<AssetSchemaInfo>,
}

#[cw_serde]
pub struct GamesListResponse {
    pub games: Vec<GameInfo>,
    pub total: u64,
    pub has_more: bool,
}

/// IBC message types for cross-contract communication
#[cw_serde]
pub enum IbcQueryMsg {
    /// Query ChimeraID contract for player passport data
    GetPlayerPassport { player: String },
    /// Query ChimeraID contract for player stamps
    GetPlayerStamps { 
        player: String, 
        game_id: Option<String>,
        pagination: Option<PaginationParams>,
    },
    /// Query ChimeraRegistry for game whitelist status
    IsGameWhitelisted { contract_address: String },
    /// Query ChimeraRegistry for asset schema
    GetAssetSchema { game_id: String, asset_type: String },
    /// Query C-Script Engine for rule evaluation
    EvaluateRule { rule_id: String, player: String },
}

#[cw_serde]
pub enum IbcQueryResponse {
    PlayerPassport(PassportInfo),
    PlayerStamps(Vec<StampData>),
    GameWhitelisted(IsGameWhitelistedResponse),
    AssetSchema(AssetSchemaResponse),
    RuleEvaluation(RuleEvaluationResult),
}

/// Cross-contract query helper structures
#[cw_serde]
pub struct CrossContractQuery {
    pub contract_address: String,
    pub query_msg: IbcQueryMsg,
    pub timeout_seconds: Option<u64>,
}

#[cw_serde]
pub struct CrossContractResponse<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
    pub query_time_ms: u64,
}

/// Performance metrics for IBC queries
#[cw_serde]
pub struct IbcQueryMetrics {
    pub query_type: String,
    pub target_contract: String,
    pub execution_time_ms: u64,
    pub success: bool,
    pub error: Option<String>,
    pub timestamp: Timestamp,
}