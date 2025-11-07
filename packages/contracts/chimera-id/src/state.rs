use cw_storage_plus::{Item, Map};
use cosmwasm_std::Addr;
use chimera_shared_types::{ChimeraIdConfig, PassportInfo, StampData};

/// Contract configuration
pub const CONFIG: Item<ChimeraIdConfig> = Item::new("config");

/// Player passports - maps player address to passport info
pub const PASSPORTS: Map<&Addr, PassportInfo> = Map::new("passports");

/// Individual stamps - maps (player_addr, stamp_index) to stamp data
/// This allows for efficient querying of stamps by player
pub const STAMPS: Map<(&Addr, u64), StampData> = Map::new("stamps");

/// Stamp counter for each player - maps player address to total stamp count
pub const STAMP_COUNTERS: Map<&Addr, u64> = Map::new("stamp_counters");

/// Passport ID counter for generating unique passport IDs
pub const PASSPORT_ID_COUNTER: Item<u64> = Item::new("passport_id_counter");

/// Duplicate stamp prevention - maps (player, game_id, achievement_type, value) to timestamp
/// This prevents the same achievement from being added multiple times
pub const STAMP_DEDUPLICATION: Map<(&Addr, &str, &str, &str), u64> = Map::new("stamp_dedup");