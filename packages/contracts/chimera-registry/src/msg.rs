use cosmwasm_schema::{cw_serde, QueryResponses};
use chimera_shared_types::{
    AssetSchema, AssetSchemaResponse, GameInfoResponse, GameMetadata, GamesListResponse,
    IsGameWhitelistedResponse, PaginationParams,
};

#[cw_serde]
pub struct InstantiateMsg {
    pub admin: String,
    pub registration_fee: Option<cosmwasm_std::Coin>,
}

#[cw_serde]
pub enum ExecuteMsg {
    /// Admin-only: Register a new game and whitelist its contract
    RegisterGame {
        game_id: String,
        contract_address: String,
        metadata: GameMetadata,
    },
    /// Game owner only: Register an asset schema for the game
    RegisterAssetSchema {
        game_id: String,
        asset_type: String,
        schema: AssetSchema,
    },
    /// Admin-only: Update game status (active/inactive)
    UpdateGameStatus { game_id: String, active: bool },
    /// Admin-only: Update contract configuration
    UpdateConfig {
        admin: Option<String>,
        registration_fee: Option<cosmwasm_std::Coin>,
    },
}

#[cw_serde]
#[derive(QueryResponses)]
pub enum QueryMsg {
    /// Check if a contract address is whitelisted
    #[returns(IsGameWhitelistedResponse)]
    IsGameWhitelisted { contract_address: String },
    /// Get game information by game ID
    #[returns(GameInfoResponse)]
    GetGame { game_id: String },
    /// Get asset schema for a specific game and asset type
    #[returns(AssetSchemaResponse)]
    GetAssetSchema { game_id: String, asset_type: String },
    /// List all registered games with pagination
    #[returns(GamesListResponse)]
    ListGames {
        pagination: Option<PaginationParams>,
        active_only: Option<bool>,
    },
    /// Get contract configuration
    #[returns(ConfigResponse)]
    GetConfig {},
}

#[cw_serde]
pub struct ConfigResponse {
    pub admin: String,
    pub registration_fee: Option<cosmwasm_std::Coin>,
}