use chimera_shared_types::{
    AssetSchemaInfo, AssetSchemaRegisteredEvent, ChimeraError, ChimeraRegistryConfig,
    GameInfo, GameRegisteredEvent, GameStatusUpdatedEvent,
};
use cosmwasm_std::{
    attr, entry_point, to_json_binary, Addr, Binary, Deps, DepsMut, Env, Event, MessageInfo,
    Order, Response, StdResult, Timestamp,
};
use cw2::set_contract_version;
use cw_storage_plus::Bound;

use crate::error::ContractError;
use crate::msg::{ConfigResponse, ExecuteMsg, InstantiateMsg, QueryMsg};
use crate::state::{ASSET_SCHEMAS, CONFIG, CONTRACT_WHITELIST, GAMES};

// Contract metadata
const CONTRACT_NAME: &str = "chimera-registry";
const CONTRACT_VERSION: &str = env!("CARGO_PKG_VERSION");

// Pagination constants
const DEFAULT_LIMIT: u32 = 10;
const MAX_LIMIT: u32 = 100;

#[entry_point]
pub fn instantiate(
    deps: DepsMut,
    _env: Env,
    info: MessageInfo,
    msg: InstantiateMsg,
) -> Result<Response, ContractError> {
    set_contract_version(deps.storage, CONTRACT_NAME, CONTRACT_VERSION)?;

    // Validate admin address
    let admin = deps.api.addr_validate(&msg.admin)?;

    // Store configuration
    let config = ChimeraRegistryConfig {
        admin,
        registration_fee: msg.registration_fee,
    };
    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new()
        .add_attribute("method", "instantiate")
        .add_attribute("admin", info.sender)
        .add_attribute("contract_name", CONTRACT_NAME)
        .add_attribute("contract_version", CONTRACT_VERSION))
}

#[entry_point]
pub fn execute(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> Result<Response, ContractError> {
    match msg {
        ExecuteMsg::RegisterGame {
            game_id,
            contract_address,
            metadata,
        } => execute_register_game(deps, env, info, game_id, contract_address, metadata),
        ExecuteMsg::RegisterAssetSchema {
            game_id,
            asset_type,
            schema,
        } => execute_register_asset_schema(deps, env, info, game_id, asset_type, schema),
        ExecuteMsg::UpdateGameStatus { game_id, active } => {
            execute_update_game_status(deps, info, game_id, active)
        }
        ExecuteMsg::UpdateConfig {
            admin,
            registration_fee,
        } => execute_update_config(deps, info, admin, registration_fee),
    }
}

#[entry_point]
pub fn query(deps: Deps, _env: Env, msg: QueryMsg) -> StdResult<Binary> {
    match msg {
        QueryMsg::IsGameWhitelisted { contract_address } => {
            to_json_binary(&query_is_game_whitelisted(deps, contract_address)?)
        }
        QueryMsg::GetGame { game_id } => to_json_binary(&query_get_game(deps, game_id)?),
        QueryMsg::GetAssetSchema {
            game_id,
            asset_type,
        } => to_json_binary(&query_get_asset_schema(deps, game_id, asset_type)?),
        QueryMsg::ListGames {
            pagination,
            active_only,
        } => to_json_binary(&query_list_games(deps, pagination, active_only)?),
        QueryMsg::GetConfig {} => to_json_binary(&query_get_config(deps)?),
    }
}

// Execute functions

fn execute_register_game(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    game_id: String,
    contract_address: String,
    metadata: chimera_shared_types::GameMetadata,
) -> Result<Response, ContractError> {
    // Check admin authorization
    let config = CONFIG.load(deps.storage)?;
    if info.sender != config.admin {
        return Err(ContractError::Chimera(ChimeraError::AdminOnly));
    }

    // Validate inputs
    validate_game_id(&game_id)?;
    let contract_addr = deps.api.addr_validate(&contract_address)?;

    // Check if game already exists
    if GAMES.has(deps.storage, &game_id) {
        return Err(ContractError::Chimera(ChimeraError::GameAlreadyRegistered {
            game_id,
        }));
    }

    // Check if contract is already whitelisted
    if CONTRACT_WHITELIST.has(deps.storage, &contract_address) {
        return Err(ContractError::Chimera(ChimeraError::InvalidValue {
            field: "contract_address".to_string(),
            reason: "Contract already whitelisted for another game".to_string(),
        }));
    }

    // Create game info
    let game_info = GameInfo {
        game_id: game_id.clone(),
        contract_address: contract_addr.clone(),
        metadata,
        active: true,
        registered_at: env.block.time,
    };

    // Store game info and whitelist entry
    GAMES.save(deps.storage, &game_id, &game_info)?;
    CONTRACT_WHITELIST.save(deps.storage, &contract_address, &game_id)?;

    // Create structured event for indexing
    let game_registered_event = Event::new("game_registered")
        .add_attribute("game_id", &game_id)
        .add_attribute("contract_address", &contract_address)
        .add_attribute("registered_by", info.sender.to_string())
        .add_attribute("game_name", &game_info.metadata.name)
        .add_attribute("game_version", &game_info.metadata.version)
        .add_attribute("block_height", env.block.height.to_string())
        .add_attribute("block_time", env.block.time.seconds().to_string());

    Ok(Response::new()
        .add_event(game_registered_event)
        .add_attribute("method", "register_game")
        .add_attribute("game_id", game_id))
}

fn execute_register_asset_schema(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    game_id: String,
    asset_type: String,
    schema: chimera_shared_types::AssetSchema,
) -> Result<Response, ContractError> {
    // Validate inputs
    validate_game_id(&game_id)?;
    validate_asset_type(&asset_type)?;
    validate_asset_schema(&schema)?;

    // Check if game exists and get game info
    let game_info = GAMES
        .load(deps.storage, &game_id)
        .map_err(|_| ContractError::Chimera(ChimeraError::GameNotFound { game_id: game_id.clone() }))?;

    // Check authorization - only admin or game contract can register schemas
    let config = CONFIG.load(deps.storage)?;
    if info.sender != config.admin && info.sender != game_info.contract_address {
        return Err(ContractError::Chimera(ChimeraError::Unauthorized));
    }

    // Check if schema already exists
    if ASSET_SCHEMAS.has(deps.storage, (&game_id, &asset_type)) {
        return Err(ContractError::Chimera(
            ChimeraError::AssetSchemaAlreadyRegistered {
                game_id,
                asset_type,
            },
        ));
    }

    // Create asset schema info
    let schema_info = AssetSchemaInfo {
        game_id: game_id.clone(),
        asset_type: asset_type.clone(),
        schema,
        registered_at: env.block.time,
    };

    // Store asset schema
    ASSET_SCHEMAS.save(deps.storage, (&game_id, &asset_type), &schema_info)?;

    // Create structured event for indexing
    let schema_registered_event = Event::new("asset_schema_registered")
        .add_attribute("game_id", &game_id)
        .add_attribute("asset_type", &asset_type)
        .add_attribute("registered_by", info.sender.to_string())
        .add_attribute("schema_version", schema_info.schema.version.to_string())
        .add_attribute("traits_count", schema_info.schema.traits.len().to_string())
        .add_attribute("block_height", env.block.height.to_string())
        .add_attribute("block_time", env.block.time.seconds().to_string());

    Ok(Response::new()
        .add_event(schema_registered_event)
        .add_attribute("method", "register_asset_schema")
        .add_attribute("game_id", game_id)
        .add_attribute("asset_type", asset_type))
}

fn execute_update_game_status(
    deps: DepsMut,
    info: MessageInfo,
    game_id: String,
    active: bool,
) -> Result<Response, ContractError> {
    // Check admin authorization
    let config = CONFIG.load(deps.storage)?;
    if info.sender != config.admin {
        return Err(ContractError::Chimera(ChimeraError::AdminOnly));
    }

    // Load and update game info
    let mut game_info = GAMES
        .load(deps.storage, &game_id)
        .map_err(|_| ContractError::Chimera(ChimeraError::GameNotFound { game_id: game_id.clone() }))?;

    game_info.active = active;
    GAMES.save(deps.storage, &game_id, &game_info)?;

    // Create structured event for indexing
    let status_updated_event = Event::new("game_status_updated")
        .add_attribute("game_id", &game_id)
        .add_attribute("active", active.to_string())
        .add_attribute("updated_by", info.sender.to_string())
        .add_attribute("contract_address", game_info.contract_address.to_string());

    Ok(Response::new()
        .add_event(status_updated_event)
        .add_attribute("method", "update_game_status")
        .add_attribute("game_id", game_id)
        .add_attribute("active", active.to_string()))
}

fn execute_update_config(
    deps: DepsMut,
    info: MessageInfo,
    admin: Option<String>,
    registration_fee: Option<cosmwasm_std::Coin>,
) -> Result<Response, ContractError> {
    // Check admin authorization
    let mut config = CONFIG.load(deps.storage)?;
    if info.sender != config.admin {
        return Err(ContractError::Chimera(ChimeraError::AdminOnly));
    }

    // Update admin if provided
    if let Some(new_admin) = admin {
        config.admin = deps.api.addr_validate(&new_admin)?;
    }

    // Update registration fee if provided
    if registration_fee.is_some() {
        config.registration_fee = registration_fee;
    }

    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new().add_attribute("method", "update_config"))
}

// Query functions

fn query_is_game_whitelisted(
    deps: Deps,
    contract_address: String,
) -> StdResult<chimera_shared_types::IsGameWhitelistedResponse> {
    let game_id = CONTRACT_WHITELIST.may_load(deps.storage, &contract_address)?;
    
    Ok(chimera_shared_types::IsGameWhitelistedResponse {
        is_whitelisted: game_id.is_some(),
        game_id,
    })
}

fn query_get_game(deps: Deps, game_id: String) -> StdResult<chimera_shared_types::GameInfoResponse> {
    let game = GAMES.may_load(deps.storage, &game_id)?;
    Ok(chimera_shared_types::GameInfoResponse { game })
}

fn query_get_asset_schema(
    deps: Deps,
    game_id: String,
    asset_type: String,
) -> StdResult<chimera_shared_types::AssetSchemaResponse> {
    let schema = ASSET_SCHEMAS.may_load(deps.storage, (&game_id, &asset_type))?;
    Ok(chimera_shared_types::AssetSchemaResponse { schema })
}

fn query_list_games(
    deps: Deps,
    pagination: Option<chimera_shared_types::PaginationParams>,
    active_only: Option<bool>,
) -> StdResult<chimera_shared_types::GamesListResponse> {
    let pagination = pagination.unwrap_or_default();
    let limit = pagination
        .limit
        .unwrap_or(DEFAULT_LIMIT)
        .min(MAX_LIMIT) as usize;

    let start = pagination.start_after.as_deref().map(Bound::exclusive);

    let games: Result<Vec<_>, _> = GAMES
        .range(deps.storage, start, None, Order::Ascending)
        .take(limit + 1) // Take one extra to check if there are more
        .collect();

    let mut games = games?;
    let has_more = games.len() > limit;
    if has_more {
        games.pop(); // Remove the extra item
    }

    // Filter by active status if requested
    let games: Vec<GameInfo> = games
        .into_iter()
        .map(|(_, game)| game)
        .filter(|game| active_only.map_or(true, |active| game.active == active))
        .collect();

    // Get total count (this is expensive for large datasets, consider caching)
    let total = GAMES
        .range(deps.storage, None, None, Order::Ascending)
        .count() as u64;

    Ok(chimera_shared_types::GamesListResponse {
        games,
        total,
        has_more,
    })
}

fn query_get_config(deps: Deps) -> StdResult<ConfigResponse> {
    let config = CONFIG.load(deps.storage)?;
    Ok(ConfigResponse {
        admin: config.admin.to_string(),
        registration_fee: config.registration_fee,
    })
}

// Validation functions

fn validate_game_id(game_id: &str) -> Result<(), ContractError> {
    if game_id.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidGameId {
            reason: "Game ID cannot be empty".to_string(),
        }));
    }

    if game_id.len() > 64 {
        return Err(ContractError::Chimera(ChimeraError::InvalidGameId {
            reason: "Game ID cannot exceed 64 characters".to_string(),
        }));
    }

    // Check for valid characters (alphanumeric, hyphens, underscores)
    if !game_id
        .chars()
        .all(|c| c.is_alphanumeric() || c == '-' || c == '_')
    {
        return Err(ContractError::Chimera(ChimeraError::InvalidGameId {
            reason: "Game ID can only contain alphanumeric characters, hyphens, and underscores"
                .to_string(),
        }));
    }

    Ok(())
}

fn validate_asset_type(asset_type: &str) -> Result<(), ContractError> {
    if asset_type.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidValue {
            field: "asset_type".to_string(),
            reason: "Asset type cannot be empty".to_string(),
        }));
    }

    if asset_type.len() > 32 {
        return Err(ContractError::Chimera(ChimeraError::InvalidValue {
            field: "asset_type".to_string(),
            reason: "Asset type cannot exceed 32 characters".to_string(),
        }));
    }

    Ok(())
}

fn validate_asset_schema(schema: &chimera_shared_types::AssetSchema) -> Result<(), ContractError> {
    // Validate traits
    if schema.traits.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidAssetSchema {
            reason: "Asset schema must have at least one trait".to_string(),
        }));
    }

    if schema.traits.len() > 50 {
        return Err(ContractError::Chimera(ChimeraError::InvalidAssetSchema {
            reason: "Asset schema cannot have more than 50 traits".to_string(),
        }));
    }

    // Validate each trait
    for trait_def in &schema.traits {
        validate_trait_definition(trait_def)?;
    }

    // Validate rarity levels
    if schema.rarity_levels.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidAssetSchema {
            reason: "Asset schema must have at least one rarity level".to_string(),
        }));
    }

    // Validate categories
    if schema.categories.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidAssetSchema {
            reason: "Asset schema must have at least one category".to_string(),
        }));
    }

    Ok(())
}

fn validate_trait_definition(
    trait_def: &chimera_shared_types::TraitDefinition,
) -> Result<(), ContractError> {
    if trait_def.name.is_empty() {
        return Err(ContractError::Chimera(ChimeraError::InvalidTraitDefinition {
            trait_name: "unknown".to_string(),
            reason: "Trait name cannot be empty".to_string(),
        }));
    }

    if trait_def.name.len() > 32 {
        return Err(ContractError::Chimera(ChimeraError::InvalidTraitDefinition {
            trait_name: trait_def.name.clone(),
            reason: "Trait name cannot exceed 32 characters".to_string(),
        }));
    }

    // Validate enum traits have possible values
    if matches!(trait_def.trait_type, chimera_shared_types::TraitType::Enum) {
        if trait_def.possible_values.is_none() || trait_def.possible_values.as_ref().unwrap().is_empty() {
            return Err(ContractError::Chimera(ChimeraError::InvalidTraitDefinition {
                trait_name: trait_def.name.clone(),
                reason: "Enum traits must have possible values defined".to_string(),
            }));
        }
    }

    Ok(())
}