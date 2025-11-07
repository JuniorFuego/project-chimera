use cw_storage_plus::{Item, Map};
use chimera_shared_types::{CScriptEngineConfig, Rule};

/// Contract configuration
pub const CONFIG: Item<CScriptEngineConfig> = Item::new("config");

/// Rules storage - indexed by rule_id
pub const RULES: Map<&str, Rule> = Map::new("rules");

/// Game rules index - maps game_id to list of rule_ids
pub const GAME_RULES: Map<&str, Vec<String>> = Map::new("game_rules");

/// Rule counter for generating unique IDs if needed
pub const RULE_COUNTER: Item<u64> = Item::new("rule_counter");