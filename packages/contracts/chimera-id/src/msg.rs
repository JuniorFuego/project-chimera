use cosmwasm_schema::{cw_serde, QueryResponses};
use cosmwasm_std::Addr;
use chimera_shared_types::{StampData, PassportInfo, ChimeraIdConfig, PaginationParams};

#[cw_serde]
pub struct InstantiateMsg {
    pub admin: String,
    pub registry_contract: String,
    pub passport_name: String,
    pub passport_symbol: String,
}

#[cw_serde]
pub enum ExecuteMsg {
    /// Add a stamp to a player's passport - only callable by whitelisted game contracts
    AddStamp {
        player: String,
        stamp_data: StampData,
    },
    /// Update contract configuration - admin only
    UpdateConfig {
        admin: Option<String>,
        registry_contract: Option<String>,
        passport_name: Option<String>,
        passport_symbol: Option<String>,
    },
}

#[cw_serde]
#[derive(QueryResponses)]
pub enum QueryMsg {
    /// Get complete passport information for a player
    #[returns(PassportResponse)]
    GetPassport { player: String },
    
    /// Get stamps for a player, optionally filtered by game
    #[returns(StampsResponse)]
    GetStamps {
        player: String,
        game_id: Option<String>,
        pagination: Option<PaginationParams>,
    },
    
    /// Get contract configuration
    #[returns(ConfigResponse)]
    GetConfig {},
    
    /// Check if a player has a passport
    #[returns(HasPassportResponse)]
    HasPassport { player: String },
    
    /// Get passport statistics for a player
    #[returns(PassportStatsResponse)]
    GetPassportStats { player: String },
}

// Response types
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
pub struct ConfigResponse {
    pub config: ChimeraIdConfig,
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