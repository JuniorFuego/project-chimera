#[cfg(not(feature = "library"))]
use cosmwasm_std::entry_point;
use cosmwasm_std::{
    to_json_binary, Addr, Binary, Deps, DepsMut, Env, Event, MessageInfo, Order, QueryRequest, Response, 
    StdResult, Timestamp, WasmQuery, WasmMsg, CosmosMsg, Attribute
};
use cw2::set_contract_version;

use crate::error::ContractError;
use crate::msg::{
    ExecuteMsg, InstantiateMsg, QueryMsg, PassportResponse, StampsResponse, ConfigResponse,
    HasPassportResponse, PassportStatsResponse
};
use crate::state::{CONFIG, PASSPORTS, STAMPS, STAMP_COUNTERS, PASSPORT_ID_COUNTER, STAMP_DEDUPLICATION};
use chimera_shared_types::{
    ChimeraIdConfig, PassportInfo, StampData, PaginationParams, StampAddedEvent,
    IbcQueryHelper, CrossContractQuery, IbcQueryMsg
};

// Contract metadata
const CONTRACT_NAME: &str = "chimera-id";
const CONTRACT_VERSION: &str = env!("CARGO_PKG_VERSION");

// Constants
const DEFAULT_PAGINATION_LIMIT: u32 = 50;
const MAX_PAGINATION_LIMIT: u32 = 100;

#[cfg_attr(not(feature = "library"), entry_point)]
pub fn instantiate(
    deps: DepsMut,
    env: Env,
    _info: MessageInfo,
    msg: InstantiateMsg,
) -> Result<Response, ContractError> {
    set_contract_version(deps.storage, CONTRACT_NAME, CONTRACT_VERSION)?;

    // Validate addresses
    let admin = deps.api.addr_validate(&msg.admin)?;
    let registry_contract = deps.api.addr_validate(&msg.registry_contract)?;

    // Validate passport name and symbol
    if msg.passport_name.is_empty() || msg.passport_name.len() > 64 {
        return Err(ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStringLength {
            field: "passport_name".to_string(),
            min: 1,
            max: 64,
        }));
    }

    if msg.passport_symbol.is_empty() || msg.passport_symbol.len() > 16 {
        return Err(ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStringLength {
            field: "passport_symbol".to_string(),
            min: 1,
            max: 16,
        }));
    }

    let config = ChimeraIdConfig {
        admin,
        registry_contract,
        passport_name: msg.passport_name,
        passport_symbol: msg.passport_symbol,
    };

    CONFIG.save(deps.storage, &config)?;
    PASSPORT_ID_COUNTER.save(deps.storage, &0u64)?;

    Ok(Response::new()
        .add_attribute("method", "instantiate")
        .add_attribute("admin", config.admin.to_string())
        .add_attribute("registry_contract", config.registry_contract.to_string())
        .add_attribute("passport_name", config.passport_name)
        .add_attribute("passport_symbol", config.passport_symbol))
}

#[cfg_attr(not(feature = "library"), entry_point)]
pub fn execute(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> Result<Response, ContractError> {
    match msg {
        ExecuteMsg::AddStamp { player, stamp_data } => {
            execute_add_stamp(deps, env, info, player, stamp_data)
        }
        ExecuteMsg::UpdateConfig {
            admin,
            registry_contract,
            passport_name,
            passport_symbol,
        } => execute_update_config(
            deps,
            info,
            admin,
            registry_contract,
            passport_name,
            passport_symbol,
        ),
    }
}

#[cfg_attr(not(feature = "library"), entry_point)]
pub fn query(deps: Deps, _env: Env, msg: QueryMsg) -> StdResult<Binary> {
    match msg {
        QueryMsg::GetPassport { player } => to_json_binary(&query_passport(deps, player)?),
        QueryMsg::GetStamps {
            player,
            game_id,
            pagination,
        } => to_json_binary(&query_stamps(deps, player, game_id, pagination)?),
        QueryMsg::GetConfig {} => to_json_binary(&query_config(deps)?),
        QueryMsg::HasPassport { player } => to_json_binary(&query_has_passport(deps, player)?),
        QueryMsg::GetPassportStats { player } => {
            to_json_binary(&query_passport_stats(deps, player)?)
        }
    }
}

// Execute functions
fn execute_add_stamp(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    player: String,
    stamp_data: StampData,
) -> Result<Response, ContractError> {
    let config = CONFIG.load(deps.storage)?;
    let player_addr = deps.api.addr_validate(&player)?;

    // Validate that the caller is whitelisted in the registry
    validate_caller_whitelisted(deps.as_ref(), &config.registry_contract, &info.sender)?;

    // Validate stamp data
    validate_stamp_data(&stamp_data, env.block.time)?;

    // Check for duplicate stamps
    let dedup_key = (
        &player_addr,
        stamp_data.game_id.as_str(),
        stamp_data.achievement_type.as_str(),
        stamp_data.value.as_str(),
    );

    if STAMP_DEDUPLICATION.has(deps.storage, dedup_key) {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::StampAlreadyExists {
                game_id: stamp_data.game_id.clone(),
                achievement_type: stamp_data.achievement_type.clone(),
                value: stamp_data.value.clone(),
            },
        ));
    }

    // Create or update passport
    let passport_id = if let Some(mut passport) = PASSPORTS.may_load(deps.storage, &player_addr)? {
        // Update existing passport
        passport.stamps.push(stamp_data.clone());
        passport.updated_at = env.block.time;
        PASSPORTS.save(deps.storage, &player_addr, &passport)?;
        passport.passport_id
    } else {
        // Create new passport (SBT)
        let passport_id_counter = PASSPORT_ID_COUNTER.load(deps.storage)?;
        let new_passport_id = format!("{}_{}", config.passport_symbol, passport_id_counter + 1);
        
        let passport = PassportInfo {
            player: player_addr.clone(),
            passport_id: new_passport_id.clone(),
            stamps: vec![stamp_data.clone()],
            created_at: env.block.time,
            updated_at: env.block.time,
        };

        PASSPORTS.save(deps.storage, &player_addr, &passport)?;
        PASSPORT_ID_COUNTER.save(deps.storage, &(passport_id_counter + 1))?;
        new_passport_id
    };

    // Add stamp to stamps storage
    let stamp_counter = STAMP_COUNTERS.may_load(deps.storage, &player_addr)?.unwrap_or(0);
    STAMPS.save(deps.storage, (&player_addr, stamp_counter), &stamp_data)?;
    STAMP_COUNTERS.save(deps.storage, &player_addr, &(stamp_counter + 1))?;

    // Mark stamp as added to prevent duplicates
    STAMP_DEDUPLICATION.save(deps.storage, dedup_key, &stamp_data.timestamp)?;

    // Create structured event for indexing
    let stamp_added_event = Event::new("stamp_added")
        .add_attribute("method", "add_stamp")
        .add_attribute("player", player_addr.to_string())
        .add_attribute("passport_id", passport_id.clone())
        .add_attribute("game_id", stamp_data.game_id.clone())
        .add_attribute("achievement_type", stamp_data.achievement_type.clone())
        .add_attribute("value", stamp_data.value.clone())
        .add_attribute("timestamp", stamp_data.timestamp.to_string())
        .add_attribute("block_height", env.block.height.to_string())
        .add_attribute("block_time", env.block.time.seconds().to_string());

    let attributes = vec![
        Attribute::new("method", "add_stamp"),
        Attribute::new("player", player_addr.to_string()),
        Attribute::new("passport_id", passport_id),
        Attribute::new("game_id", stamp_data.game_id.clone()),
        Attribute::new("achievement_type", stamp_data.achievement_type.clone()),
        Attribute::new("value", stamp_data.value.clone()),
        Attribute::new("timestamp", stamp_data.timestamp.to_string()),
    ];

    Ok(Response::new()
        .add_event(stamp_added_event)
        .add_attributes(attributes))
}

fn execute_update_config(
    deps: DepsMut,
    info: MessageInfo,
    admin: Option<String>,
    registry_contract: Option<String>,
    passport_name: Option<String>,
    passport_symbol: Option<String>,
) -> Result<Response, ContractError> {
    let mut config = CONFIG.load(deps.storage)?;

    // Only admin can update config
    if info.sender != config.admin {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::AdminOnly,
        ));
    }

    let mut attributes = vec![Attribute::new("method", "update_config")];

    if let Some(admin_str) = admin {
        let new_admin = deps.api.addr_validate(&admin_str)?;
        config.admin = new_admin.clone();
        attributes.push(Attribute::new("new_admin", new_admin.to_string()));
    }

    if let Some(registry_str) = registry_contract {
        let new_registry = deps.api.addr_validate(&registry_str)?;
        config.registry_contract = new_registry.clone();
        attributes.push(Attribute::new("new_registry_contract", new_registry.to_string()));
    }

    if let Some(name) = passport_name {
        if name.is_empty() || name.len() > 64 {
            return Err(ContractError::Chimera(
                chimera_shared_types::ChimeraError::InvalidStringLength {
                    field: "passport_name".to_string(),
                    min: 1,
                    max: 64,
                },
            ));
        }
        config.passport_name = name.clone();
        attributes.push(Attribute::new("new_passport_name", name));
    }

    if let Some(symbol) = passport_symbol {
        if symbol.is_empty() || symbol.len() > 16 {
            return Err(ContractError::Chimera(
                chimera_shared_types::ChimeraError::InvalidStringLength {
                    field: "passport_symbol".to_string(),
                    min: 1,
                    max: 16,
                },
            ));
        }
        config.passport_symbol = symbol.clone();
        attributes.push(Attribute::new("new_passport_symbol", symbol));
    }

    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new().add_attributes(attributes))
}

// Query functions
fn query_passport(deps: Deps, player: String) -> StdResult<PassportResponse> {
    let player_addr = deps.api.addr_validate(&player)?;
    let passport = PASSPORTS.may_load(deps.storage, &player_addr)?;
    Ok(PassportResponse { passport })
}

fn query_stamps(
    deps: Deps,
    player: String,
    game_id: Option<String>,
    pagination: Option<PaginationParams>,
) -> StdResult<StampsResponse> {
    let player_addr = deps.api.addr_validate(&player)?;
    
    let pagination = pagination.unwrap_or(PaginationParams {
        start_after: None,
        limit: Some(DEFAULT_PAGINATION_LIMIT),
    });

    let limit = pagination
        .limit
        .unwrap_or(DEFAULT_PAGINATION_LIMIT)
        .min(MAX_PAGINATION_LIMIT) as usize;

    let start_after = pagination
        .start_after
        .map(|s| s.parse::<u64>().unwrap_or(0))
        .unwrap_or(0);

    let stamps: Vec<StampData> = STAMPS
        .prefix(&player_addr)
        .range(deps.storage, Some(cosmwasm_std::Bound::exclusive((start_after,))), None, Order::Ascending)
        .take(limit + 1) // Take one extra to check if there are more
        .filter_map(|item| {
            if let Ok((_, stamp)) = item {
                // Filter by game_id if specified
                if let Some(ref filter_game_id) = game_id {
                    if stamp.game_id != *filter_game_id {
                        return None;
                    }
                }
                Some(stamp)
            } else {
                None
            }
        })
        .collect();

    let has_more = stamps.len() > limit;
    let stamps = if has_more {
        stamps[..limit].to_vec()
    } else {
        stamps
    };

    let total = STAMP_COUNTERS.may_load(deps.storage, &player_addr)?.unwrap_or(0);

    Ok(StampsResponse {
        stamps,
        total,
        has_more,
    })
}

fn query_config(deps: Deps) -> StdResult<ConfigResponse> {
    let config = CONFIG.load(deps.storage)?;
    Ok(ConfigResponse { config })
}

fn query_has_passport(deps: Deps, player: String) -> StdResult<HasPassportResponse> {
    let player_addr = deps.api.addr_validate(&player)?;
    if let Some(passport) = PASSPORTS.may_load(deps.storage, &player_addr)? {
        Ok(HasPassportResponse {
            has_passport: true,
            passport_id: Some(passport.passport_id),
        })
    } else {
        Ok(HasPassportResponse {
            has_passport: false,
            passport_id: None,
        })
    }
}

fn query_passport_stats(deps: Deps, player: String) -> StdResult<PassportStatsResponse> {
    let player_addr = deps.api.addr_validate(&player)?;
    let total_stamps = STAMP_COUNTERS.may_load(deps.storage, &player_addr)?.unwrap_or(0);

    if total_stamps == 0 {
        return Ok(PassportStatsResponse {
            total_stamps: 0,
            games_played: 0,
            first_stamp: None,
            last_stamp: None,
            achievement_types: vec![],
        });
    }

    let stamps: Vec<StampData> = STAMPS
        .prefix(&player_addr)
        .range(deps.storage, None, None, Order::Ascending)
        .filter_map(|item| item.ok().map(|(_, stamp)| stamp))
        .collect();

    let mut games_played = std::collections::HashSet::new();
    let mut achievement_types = std::collections::HashSet::new();
    let mut first_stamp: Option<u64> = None;
    let mut last_stamp: Option<u64> = None;

    for stamp in stamps {
        games_played.insert(stamp.game_id);
        achievement_types.insert(stamp.achievement_type);

        if first_stamp.is_none() || stamp.timestamp < first_stamp.unwrap() {
            first_stamp = Some(stamp.timestamp);
        }

        if last_stamp.is_none() || stamp.timestamp > last_stamp.unwrap() {
            last_stamp = Some(stamp.timestamp);
        }
    }

    Ok(PassportStatsResponse {
        total_stamps,
        games_played: games_played.len() as u64,
        first_stamp,
        last_stamp,
        achievement_types: achievement_types.into_iter().collect(),
    })
}

// Helper functions
fn validate_caller_whitelisted(
    deps: Deps,
    registry_contract: &Addr,
    caller: &Addr,
) -> Result<(), ContractError> {
    // Query the registry contract to check if the caller is whitelisted
    let query_msg = chimera_shared_types::ChimeraRegistryQueryMsg::IsGameWhitelisted {
        contract_address: caller.to_string(),
    };

    let query_request = QueryRequest::Wasm(WasmQuery::Smart {
        contract_addr: registry_contract.to_string(),
        msg: to_json_binary(&query_msg)?,
    });

    let response: chimera_shared_types::IsGameWhitelistedResponse = deps.querier.query(&query_request)?;

    if !response.is_whitelisted {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::ContractNotWhitelisted {
                contract_address: caller.to_string(),
            },
        ));
    }

    Ok(())
}

fn validate_stamp_data(stamp_data: &StampData, current_time: Timestamp) -> Result<(), ContractError> {
    // Validate game_id
    if stamp_data.game_id.is_empty() || stamp_data.game_id.len() > 64 {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::InvalidStampData {
                reason: "game_id must be between 1 and 64 characters".to_string(),
            },
        ));
    }

    // Validate achievement_type
    if stamp_data.achievement_type.is_empty() || stamp_data.achievement_type.len() > 128 {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::InvalidStampData {
                reason: "achievement_type must be between 1 and 128 characters".to_string(),
            },
        ));
    }

    // Validate value
    if stamp_data.value.is_empty() || stamp_data.value.len() > 256 {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::InvalidStampData {
                reason: "value must be between 1 and 256 characters".to_string(),
            },
        ));
    }

    // Validate metadata length if present
    if let Some(ref metadata) = stamp_data.metadata {
        if metadata.len() > 1024 {
            return Err(ContractError::Chimera(
                chimera_shared_types::ChimeraError::InvalidStampData {
                    reason: "metadata must be less than 1024 characters".to_string(),
                },
            ));
        }
    }

    // Validate timestamp - should not be in the future
    let current_timestamp = current_time.seconds();
    if stamp_data.timestamp > current_timestamp {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::InvalidTimestamp {
                timestamp: stamp_data.timestamp,
            },
        ));
    }

    // Validate timestamp - should not be too old (more than 1 year)
    let one_year_ago = current_timestamp.saturating_sub(365 * 24 * 60 * 60);
    if stamp_data.timestamp < one_year_ago {
        return Err(ContractError::Chimera(
            chimera_shared_types::ChimeraError::InvalidTimestamp {
                timestamp: stamp_data.timestamp,
            },
        ));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use cosmwasm_std::testing::{mock_dependencies, mock_env, mock_info, MockQuerier};
    use cosmwasm_std::{from_json, Coin, Uint128};
    use chimera_shared_types::{IsGameWhitelistedResponse, StampData};

    fn mock_querier_with_whitelist(whitelisted_contracts: Vec<&str>) -> MockQuerier {
        let mut querier = MockQuerier::new(&[]);
        
        // Mock the registry contract responses
        querier.update_wasm(move |query| {
            match query {
                WasmQuery::Smart { contract_addr: _, msg } => {
                    let parsed: Result<chimera_shared_types::ChimeraRegistryQueryMsg, _> = from_json(msg);
                    if let Ok(chimera_shared_types::ChimeraRegistryQueryMsg::IsGameWhitelisted { contract_address }) = parsed {
                        let is_whitelisted = whitelisted_contracts.contains(&contract_address.as_str());
                        let response = IsGameWhitelistedResponse {
                            is_whitelisted,
                            game_id: if is_whitelisted { Some("test_game".to_string()) } else { None },
                        };
                        cosmwasm_std::SystemResult::Ok(cosmwasm_std::ContractResult::Ok(to_json_binary(&response).unwrap()))
                    } else {
                        cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::InvalidRequest {
                            error: "Unsupported query".to_string(),
                            request: msg.clone(),
                        })
                    }
                }
                _ => cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::UnsupportedRequest {
                    kind: "Unsupported request".to_string(),
                }),
            }
        });
        
        querier
    }

    #[test]
    fn proper_initialization() {
        let mut deps = mock_dependencies();
        let msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        let res = instantiate(deps.as_mut(), mock_env(), info, msg).unwrap();
        
        assert_eq!(res.attributes.len(), 5);
        assert_eq!(res.attributes[0].value, "instantiate");
        
        // Check config was saved
        let config = CONFIG.load(&deps.storage).unwrap();
        assert_eq!(config.admin, Addr::unchecked("admin"));
        assert_eq!(config.registry_contract, Addr::unchecked("registry"));
        assert_eq!(config.passport_name, "Chimera Passport");
        assert_eq!(config.passport_symbol, "CHIMERA");
    }

    #[test]
    fn initialization_validates_inputs() {
        let mut deps = mock_dependencies();
        
        // Test empty passport name
        let msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        let err = instantiate(deps.as_mut(), mock_env(), info, msg).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStringLength { .. })));

        // Test empty passport symbol
        let msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "".to_string(),
        };
        let info = mock_info("creator", &[]);
        let err = instantiate(deps.as_mut(), mock_env(), info, msg).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStringLength { .. })));
    }

    #[test]
    fn add_stamp_creates_new_passport() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Add stamp from whitelisted game contract
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: Some("First level milestone".to_string()),
            timestamp: 1234567890,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data: stamp_data.clone(),
        };
        let info = mock_info("game_contract", &[]);
        let res = execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        // Check response attributes
        assert_eq!(res.attributes.len(), 7);
        assert_eq!(res.attributes[0].value, "add_stamp");
        assert_eq!(res.attributes[1].value, "player1");
        assert_eq!(res.attributes[2].value, "CHIMERA_1"); // First passport ID

        // Check passport was created
        let passport = PASSPORTS.load(&deps.storage, &Addr::unchecked("player1")).unwrap();
        assert_eq!(passport.passport_id, "CHIMERA_1");
        assert_eq!(passport.stamps.len(), 1);
        assert_eq!(passport.stamps[0].game_id, "test_game");
        assert_eq!(passport.stamps[0].achievement_type, "level_reached");
        assert_eq!(passport.stamps[0].value, "10");

        // Check stamp counter
        let counter = STAMP_COUNTERS.load(&deps.storage, &Addr::unchecked("player1")).unwrap();
        assert_eq!(counter, 1);

        // Check deduplication entry
        let dedup_key = (
            &Addr::unchecked("player1"),
            "test_game",
            "level_reached",
            "10",
        );
        assert!(STAMP_DEDUPLICATION.has(&deps.storage, dedup_key));
    }

    #[test]
    fn add_stamp_to_existing_passport() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize and create first stamp
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Add first stamp
        let stamp_data1 = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: 1234567890,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data: stamp_data1,
        };
        let info = mock_info("game_contract", &[]);
        execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        // Add second stamp
        let stamp_data2 = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "boss_defeated".to_string(),
            value: "dragon_king".to_string(),
            metadata: Some("Epic boss battle".to_string()),
            timestamp: 1234567900,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data: stamp_data2,
        };
        let info = mock_info("game_contract", &[]);
        execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        // Check passport has both stamps
        let passport = PASSPORTS.load(&deps.storage, &Addr::unchecked("player1")).unwrap();
        assert_eq!(passport.stamps.len(), 2);
        assert_eq!(passport.stamps[1].achievement_type, "boss_defeated");

        // Check stamp counter
        let counter = STAMP_COUNTERS.load(&deps.storage, &Addr::unchecked("player1")).unwrap();
        assert_eq!(counter, 2);
    }

    #[test]
    fn add_stamp_rejects_unauthorized_caller() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["authorized_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Try to add stamp from unauthorized contract
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: 1234567890,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data,
        };
        let info = mock_info("unauthorized_contract", &[]);
        let err = execute(deps.as_mut(), mock_env(), info, msg).unwrap_err();

        assert!(matches!(
            err,
            ContractError::Chimera(chimera_shared_types::ChimeraError::ContractNotWhitelisted { .. })
        ));
    }

    #[test]
    fn add_stamp_prevents_duplicates() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Add first stamp
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: 1234567890,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data: stamp_data.clone(),
        };
        let info = mock_info("game_contract", &[]);
        execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        // Try to add the same stamp again
        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data,
        };
        let info = mock_info("game_contract", &[]);
        let err = execute(deps.as_mut(), mock_env(), info, msg).unwrap_err();

        assert!(matches!(
            err,
            ContractError::Chimera(chimera_shared_types::ChimeraError::StampAlreadyExists { .. })
        ));
    }

    #[test]
    fn add_stamp_validates_timestamp() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        let env = mock_env();
        let current_time = env.block.time.seconds();

        // Try to add stamp with future timestamp
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: current_time + 3600, // 1 hour in the future
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data,
        };
        let info = mock_info("game_contract", &[]);
        let err = execute(deps.as_mut(), env.clone(), info, msg).unwrap_err();

        assert!(matches!(
            err,
            ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidTimestamp { .. })
        ));

        // Try to add stamp with very old timestamp (more than 1 year)
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: current_time - (366 * 24 * 60 * 60), // More than 1 year ago
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data,
        };
        let info = mock_info("game_contract", &[]);
        let err = execute(deps.as_mut(), env, info, msg).unwrap_err();

        assert!(matches!(
            err,
            ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidTimestamp { .. })
        ));
    }

    #[test]
    fn update_config_admin_only() {
        let mut deps = mock_dependencies();
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Try to update config as non-admin
        let msg = ExecuteMsg::UpdateConfig {
            admin: Some("new_admin".to_string()),
            registry_contract: None,
            passport_name: None,
            passport_symbol: None,
        };
        let info = mock_info("not_admin", &[]);
        let err = execute(deps.as_mut(), mock_env(), info, msg).unwrap_err();

        assert!(matches!(
            err,
            ContractError::Chimera(chimera_shared_types::ChimeraError::AdminOnly)
        ));

        // Update config as admin
        let msg = ExecuteMsg::UpdateConfig {
            admin: Some("new_admin".to_string()),
            registry_contract: Some("new_registry".to_string()),
            passport_name: Some("New Passport".to_string()),
            passport_symbol: Some("NEW".to_string()),
        };
        let info = mock_info("admin", &[]);
        let res = execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        assert_eq!(res.attributes.len(), 5); // method + 4 updates

        // Check config was updated
        let config = CONFIG.load(&deps.storage).unwrap();
        assert_eq!(config.admin, Addr::unchecked("new_admin"));
        assert_eq!(config.registry_contract, Addr::unchecked("new_registry"));
        assert_eq!(config.passport_name, "New Passport");
        assert_eq!(config.passport_symbol, "NEW");
    }

    #[test]
    fn query_passport() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize and add stamp
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Query non-existent passport
        let res = query_passport(deps.as_ref(), "player1".to_string()).unwrap();
        assert!(res.passport.is_none());

        // Add stamp to create passport
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: None,
            timestamp: 1234567890,
        };

        let msg = ExecuteMsg::AddStamp {
            player: "player1".to_string(),
            stamp_data,
        };
        let info = mock_info("game_contract", &[]);
        execute(deps.as_mut(), mock_env(), info, msg).unwrap();

        // Query existing passport
        let res = query_passport(deps.as_ref(), "player1".to_string()).unwrap();
        assert!(res.passport.is_some());
        let passport = res.passport.unwrap();
        assert_eq!(passport.passport_id, "CHIMERA_1");
        assert_eq!(passport.stamps.len(), 1);
    }

    #[test]
    fn query_stamps_with_pagination() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Add multiple stamps
        for i in 0..5 {
            let stamp_data = StampData {
                game_id: "test_game".to_string(),
                achievement_type: format!("achievement_{}", i),
                value: i.to_string(),
                metadata: None,
                timestamp: 1234567890 + i,
            };

            let msg = ExecuteMsg::AddStamp {
                player: "player1".to_string(),
                stamp_data,
            };
            let info = mock_info("game_contract", &[]);
            execute(deps.as_mut(), mock_env(), info, msg).unwrap();
        }

        // Query stamps with pagination
        let res = query_stamps(
            deps.as_ref(),
            "player1".to_string(),
            None,
            Some(PaginationParams {
                start_after: None,
                limit: Some(3),
            }),
        ).unwrap();

        assert_eq!(res.stamps.len(), 3);
        assert_eq!(res.total, 5);
        assert!(res.has_more);

        // Query with game filter
        let res = query_stamps(
            deps.as_ref(),
            "player1".to_string(),
            Some("test_game".to_string()),
            None,
        ).unwrap();

        assert_eq!(res.stamps.len(), 5);
        assert_eq!(res.total, 5);
        assert!(!res.has_more);
    }

    #[test]
    fn query_passport_stats() {
        let mut deps = mock_dependencies();
        deps.querier = mock_querier_with_whitelist(vec!["game_contract"]);
        
        // Initialize contract
        let init_msg = InstantiateMsg {
            admin: "admin".to_string(),
            registry_contract: "registry".to_string(),
            passport_name: "Chimera Passport".to_string(),
            passport_symbol: "CHIMERA".to_string(),
        };
        let info = mock_info("creator", &[]);
        instantiate(deps.as_mut(), mock_env(), info, init_msg).unwrap();

        // Query stats for player with no stamps
        let res = query_passport_stats(deps.as_ref(), "player1".to_string()).unwrap();
        assert_eq!(res.total_stamps, 0);
        assert_eq!(res.games_played, 0);
        assert!(res.first_stamp.is_none());
        assert!(res.last_stamp.is_none());

        // Add stamps from different games
        let stamps = vec![
            StampData {
                game_id: "game1".to_string(),
                achievement_type: "level_reached".to_string(),
                value: "10".to_string(),
                metadata: None,
                timestamp: 1234567890,
            },
            StampData {
                game_id: "game2".to_string(),
                achievement_type: "boss_defeated".to_string(),
                value: "dragon".to_string(),
                metadata: None,
                timestamp: 1234567900,
            },
            StampData {
                game_id: "game1".to_string(),
                achievement_type: "boss_defeated".to_string(),
                value: "orc_chief".to_string(),
                metadata: None,
                timestamp: 1234567910,
            },
        ];

        for stamp_data in stamps {
            let msg = ExecuteMsg::AddStamp {
                player: "player1".to_string(),
                stamp_data,
            };
            let info = mock_info("game_contract", &[]);
            execute(deps.as_mut(), mock_env(), info, msg).unwrap();
        }

        // Query stats
        let res = query_passport_stats(deps.as_ref(), "player1".to_string()).unwrap();
        assert_eq!(res.total_stamps, 3);
        assert_eq!(res.games_played, 2); // game1 and game2
        assert_eq!(res.first_stamp, Some(1234567890));
        assert_eq!(res.last_stamp, Some(1234567910));
        assert_eq!(res.achievement_types.len(), 2); // level_reached and boss_defeated
    }

    #[test]
    fn validate_stamp_data_edge_cases() {
        let current_time = Timestamp::from_seconds(1234567890);

        // Test empty game_id
        let stamp_data = StampData {
            game_id: "".to_string(),
            achievement_type: "test".to_string(),
            value: "test".to_string(),
            metadata: None,
            timestamp: current_time.seconds(),
        };
        let err = validate_stamp_data(&stamp_data, current_time).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStampData { .. })));

        // Test very long metadata
        let long_metadata = "a".repeat(1025);
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "test".to_string(),
            value: "test".to_string(),
            metadata: Some(long_metadata),
            timestamp: current_time.seconds(),
        };
        let err = validate_stamp_data(&stamp_data, current_time).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(chimera_shared_types::ChimeraError::InvalidStampData { .. })));

        // Test valid stamp data
        let stamp_data = StampData {
            game_id: "test_game".to_string(),
            achievement_type: "level_reached".to_string(),
            value: "10".to_string(),
            metadata: Some("Valid metadata".to_string()),
            timestamp: current_time.seconds() - 3600, // 1 hour ago
        };
        assert!(validate_stamp_data(&stamp_data, current_time).is_ok());
    }
}