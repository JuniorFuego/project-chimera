use chimera_shared_types::{AssetSchemaInfo, ChimeraRegistryConfig, GameInfo};
use cw_storage_plus::{Item, Map};

/// Contract configuration
pub const CONFIG: Item<ChimeraRegistryConfig> = Item::new("config");

/// Map of game_id -> GameInfo
pub const GAMES: Map<&str, GameInfo> = Map::new("games");

/// Map of contract_address -> game_id for whitelist lookups
pub const CONTRACT_WHITELIST: Map<&str, String> = Map::new("contract_whitelist");

/// Map of (game_id, asset_type) -> AssetSchemaInfo
pub const ASSET_SCHEMAS: Map<(&str, &str), AssetSchemaInfo> = Map::new("asset_schemas");