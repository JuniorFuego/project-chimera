use cosmwasm_std::{
    entry_point, to_json_binary, Addr, Binary, Deps, DepsMut, Env, Event, MessageInfo, Order, Response,
    StdResult, Timestamp, QueryRequest, WasmQuery,
};
use cw2::set_contract_version;

use crate::error::ContractError;
use crate::msg::{
    ConfigResponse, ExecuteMsg, InstantiateMsg, QueryMsg, RuleEvaluationResponse, RuleResponse,
    RulesListResponse,
};
use crate::state::{CONFIG, GAME_RULES, RULES, RULE_COUNTER};
use chimera_shared_types::{
    ChimeraRegistryQueryMsg, Condition, ConditionResult, ConditionType, GameInfoResponse,
    LogicalOperator, Operator, PaginationParams, PassportInfo, Rule, RuleEvaluationResult,
    StampData, RuleCreatedEvent, RuleEvaluatedEvent, RuleStatusUpdatedEvent,
    IbcQueryHelper, CrossContractQuery, IbcQueryMsg, PassportResponse, StampsResponse,
};

// Contract metadata
const CONTRACT_NAME: &str = "c-script-engine";
const CONTRACT_VERSION: &str = env!("CARGO_PKG_VERSION");

#[entry_point]
pub fn instantiate(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: InstantiateMsg,
) -> Result<Response, ContractError> {
    set_contract_version(deps.storage, CONTRACT_NAME, CONTRACT_VERSION)?;

    // Validate admin address
    let admin = deps.api.addr_validate(&msg.config.admin.to_string())?;
    
    // Store configuration
    CONFIG.save(deps.storage, &msg.config)?;
    
    // Initialize rule counter
    RULE_COUNTER.save(deps.storage, &0u64)?;

    Ok(Response::new()
        .add_attribute("method", "instantiate")
        .add_attribute("admin", admin)
        .add_attribute("max_conditions_per_rule", msg.config.max_conditions_per_rule.to_string()))
}

#[entry_point]
pub fn execute(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> Result<Response, ContractError> {
    match msg {
        ExecuteMsg::CreateRule {
            rule_id,
            game_id,
            name,
            description,
            conditions,
        } => execute_create_rule(deps, env, info, rule_id, game_id, name, description, conditions),
        ExecuteMsg::UpdateRule {
            rule_id,
            name,
            description,
            conditions,
        } => execute_update_rule(deps, env, info, rule_id, name, description, conditions),
        ExecuteMsg::DeactivateRule { rule_id } => execute_deactivate_rule(deps, env, info, rule_id),
        ExecuteMsg::ReactivateRule { rule_id } => execute_reactivate_rule(deps, env, info, rule_id),
        ExecuteMsg::UpdateConfig { config } => execute_update_config(deps, env, info, config),
    }
}

#[entry_point]
pub fn query(deps: Deps, env: Env, msg: QueryMsg) -> StdResult<Binary> {
    match msg {
        QueryMsg::EvaluateRule { rule_id, player } => {
            to_json_binary(&query_evaluate_rule(deps, env, rule_id, player)?)
        }
        QueryMsg::GetRule { rule_id } => to_json_binary(&query_get_rule(deps, rule_id)?),
        QueryMsg::ListRules {
            game_id,
            pagination,
            active_only,
        } => to_json_binary(&query_list_rules(deps, game_id, pagination, active_only)?),
        QueryMsg::ListAllRules {
            pagination,
            active_only,
        } => to_json_binary(&query_list_all_rules(deps, pagination, active_only)?),
        QueryMsg::GetConfig {} => to_json_binary(&query_get_config(deps)?),
    }
}

// Execute functions
fn execute_create_rule(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    rule_id: String,
    game_id: String,
    name: String,
    description: String,
    conditions: Vec<Condition>,
) -> Result<Response, ContractError> {
    let config = CONFIG.load(deps.storage)?;

    // Validate conditions count
    if conditions.len() > config.max_conditions_per_rule as usize {
        return Err(ContractError::TooManyConditions {
            max: config.max_conditions_per_rule,
            provided: conditions.len() as u32,
        });
    }

    // Validate conditions
    validate_conditions(&conditions)?;

    // Check if rule already exists
    if RULES.has(deps.storage, &rule_id) {
        return Err(ContractError::RuleAlreadyExists { rule_id });
    }

    // Create rule
    let rule = Rule {
        rule_id: rule_id.clone(),
        game_id: game_id.clone(),
        name,
        description,
        conditions,
        active: true,
        created_at: env.block.time,
        updated_at: env.block.time,
    };

    // Save rule
    RULES.save(deps.storage, &rule_id, &rule)?;

    // Update game rules index
    let mut game_rules = GAME_RULES.may_load(deps.storage, &game_id)?.unwrap_or_default();
    game_rules.push(rule_id.clone());
    GAME_RULES.save(deps.storage, &game_id, &game_rules)?;

    // Increment counter
    let counter = RULE_COUNTER.load(deps.storage)?;
    RULE_COUNTER.save(deps.storage, &(counter + 1))?;

    // Create structured event for indexing
    let rule_created_event = Event::new("rule_created")
        .add_attribute("rule_id", &rule_id)
        .add_attribute("game_id", &game_id)
        .add_attribute("created_by", info.sender.to_string())
        .add_attribute("rule_name", &rule.name)
        .add_attribute("conditions_count", rule.conditions.len().to_string())
        .add_attribute("block_height", env.block.height.to_string())
        .add_attribute("block_time", env.block.time.seconds().to_string());

    Ok(Response::new()
        .add_event(rule_created_event)
        .add_attribute("method", "create_rule")
        .add_attribute("rule_id", rule_id)
        .add_attribute("game_id", game_id)
        .add_attribute("creator", info.sender))
}

fn execute_update_rule(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    rule_id: String,
    name: Option<String>,
    description: Option<String>,
    conditions: Option<Vec<Condition>>,
) -> Result<Response, ContractError> {
    let config = CONFIG.load(deps.storage)?;
    let mut rule = RULES.load(deps.storage, &rule_id)?;

    // Validate conditions if provided
    if let Some(ref new_conditions) = conditions {
        if new_conditions.len() > config.max_conditions_per_rule as usize {
            return Err(ContractError::TooManyConditions {
                max: config.max_conditions_per_rule,
                provided: new_conditions.len() as u32,
            });
        }
        validate_conditions(new_conditions)?;
    }

    // Update fields
    if let Some(new_name) = name {
        rule.name = new_name;
    }
    if let Some(new_description) = description {
        rule.description = new_description;
    }
    if let Some(new_conditions) = conditions {
        rule.conditions = new_conditions;
    }
    rule.updated_at = env.block.time;

    // Save updated rule
    RULES.save(deps.storage, &rule_id, &rule)?;

    Ok(Response::new()
        .add_attribute("method", "update_rule")
        .add_attribute("rule_id", rule_id)
        .add_attribute("updater", info.sender))
}

fn execute_deactivate_rule(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    rule_id: String,
) -> Result<Response, ContractError> {
    let mut rule = RULES.load(deps.storage, &rule_id)?;
    
    if !rule.active {
        return Err(ContractError::RuleAlreadyInactive { rule_id });
    }

    rule.active = false;
    rule.updated_at = env.block.time;
    RULES.save(deps.storage, &rule_id, &rule)?;

    // Create structured event for indexing
    let rule_status_event = Event::new("rule_status_updated")
        .add_attribute("rule_id", &rule_id)
        .add_attribute("active", "false")
        .add_attribute("updated_by", info.sender.to_string())
        .add_attribute("game_id", &rule.game_id);

    Ok(Response::new()
        .add_event(rule_status_event)
        .add_attribute("method", "deactivate_rule")
        .add_attribute("rule_id", rule_id)
        .add_attribute("deactivator", info.sender))
}

fn execute_reactivate_rule(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    rule_id: String,
) -> Result<Response, ContractError> {
    let mut rule = RULES.load(deps.storage, &rule_id)?;
    
    if rule.active {
        return Err(ContractError::RuleAlreadyActive { rule_id });
    }

    rule.active = true;
    rule.updated_at = env.block.time;
    RULES.save(deps.storage, &rule_id, &rule)?;

    // Create structured event for indexing
    let rule_status_event = Event::new("rule_status_updated")
        .add_attribute("rule_id", &rule_id)
        .add_attribute("active", "true")
        .add_attribute("updated_by", info.sender.to_string())
        .add_attribute("game_id", &rule.game_id);

    Ok(Response::new()
        .add_event(rule_status_event)
        .add_attribute("method", "reactivate_rule")
        .add_attribute("rule_id", rule_id)
        .add_attribute("reactivator", info.sender))
}

fn execute_update_config(
    deps: DepsMut,
    _env: Env,
    info: MessageInfo,
    config: chimera_shared_types::CScriptEngineConfig,
) -> Result<Response, ContractError> {
    let current_config = CONFIG.load(deps.storage)?;
    
    // Only admin can update config
    if info.sender != current_config.admin {
        return Err(ContractError::Unauthorized);
    }

    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new()
        .add_attribute("method", "update_config")
        .add_attribute("admin", info.sender))
}

// Query functions
fn query_evaluate_rule(
    deps: Deps,
    env: Env,
    rule_id: String,
    player: String,
) -> StdResult<RuleEvaluationResponse> {
    let start_time = env.block.time;
    let rule = RULES.load(deps.storage, &rule_id)?;
    let player_addr = deps.api.addr_validate(&player)?;

    if !rule.active {
        return Err(cosmwasm_std::StdError::generic_err("Rule is not active"));
    }

    // Evaluate all conditions
    let mut condition_results = Vec::new();
    let mut overall_result = true;
    let mut current_logical_result = true;

    for (index, condition) in rule.conditions.iter().enumerate() {
        let condition_result = evaluate_condition(deps, &player_addr, condition)?;
        
        condition_results.push(ConditionResult {
            condition_index: index as u32,
            result: condition_result.result,
            actual_value: condition_result.actual_value,
            error: condition_result.error,
        });

        // Apply logical operators
        if index == 0 {
            current_logical_result = condition_result.result;
        } else {
            match rule.conditions[index - 1].logical_operator {
                Some(LogicalOperator::And) => {
                    current_logical_result = current_logical_result && condition_result.result;
                }
                Some(LogicalOperator::Or) => {
                    current_logical_result = current_logical_result || condition_result.result;
                }
                None => {
                    // Default to AND if no operator specified
                    current_logical_result = current_logical_result && condition_result.result;
                }
            }
        }
    }

    overall_result = current_logical_result;

    // Calculate evaluation time
    let evaluation_time_ms = (env.block.time.seconds() - start_time.seconds()) * 1000;

    let evaluation_result = RuleEvaluationResult {
        rule_id: rule_id.clone(),
        player: player_addr.clone(),
        result: overall_result,
        evaluated_at: env.block.time,
        condition_results,
    };

    Ok(RuleEvaluationResponse {
        result: evaluation_result,
    })
}

fn query_get_rule(deps: Deps, rule_id: String) -> StdResult<RuleResponse> {
    let rule = RULES.may_load(deps.storage, &rule_id)?;
    Ok(RuleResponse { rule })
}

fn query_list_rules(
    deps: Deps,
    game_id: String,
    pagination: Option<PaginationParams>,
    active_only: Option<bool>,
) -> StdResult<RulesListResponse> {
    let game_rule_ids = GAME_RULES.may_load(deps.storage, &game_id)?.unwrap_or_default();
    
    let mut rules = Vec::new();
    for rule_id in game_rule_ids {
        if let Ok(rule) = RULES.load(deps.storage, &rule_id) {
            if active_only.unwrap_or(false) && !rule.active {
                continue;
            }
            rules.push(rule);
        }
    }

    // Apply pagination
    let pagination = pagination.unwrap_or_default();
    let limit = pagination.limit.unwrap_or(50) as usize;
    let start_index = if let Some(start_after) = pagination.start_after {
        rules.iter().position(|r| r.rule_id == start_after).unwrap_or(0) + 1
    } else {
        0
    };

    let total = rules.len() as u64;
    let end_index = std::cmp::min(start_index + limit, rules.len());
    let paginated_rules = rules[start_index..end_index].to_vec();
    let has_more = end_index < rules.len();

    Ok(RulesListResponse {
        rules: paginated_rules,
        total,
        has_more,
    })
}

fn query_list_all_rules(
    deps: Deps,
    pagination: Option<PaginationParams>,
    active_only: Option<bool>,
) -> StdResult<RulesListResponse> {
    let pagination = pagination.unwrap_or_default();
    let limit = pagination.limit.unwrap_or(50);
    
    let start_after = pagination.start_after.as_deref();
    
    let rules: Result<Vec<_>, _> = RULES
        .range(deps.storage, start_after.map(|s| cosmwasm_std::Bound::exclusive(s)), None, Order::Ascending)
        .take(limit as usize + 1) // Take one extra to check if there are more
        .collect();
    
    let mut rules = rules?;
    let has_more = rules.len() > limit as usize;
    if has_more {
        rules.pop(); // Remove the extra item
    }
    
    let mut filtered_rules = Vec::new();
    for (_, rule) in rules {
        if active_only.unwrap_or(false) && !rule.active {
            continue;
        }
        filtered_rules.push(rule);
    }
    
    let total = RULES.keys(deps.storage, None, None, Order::Ascending).count() as u64;

    Ok(RulesListResponse {
        rules: filtered_rules,
        total,
        has_more,
    })
}

fn query_get_config(deps: Deps) -> StdResult<ConfigResponse> {
    let config = CONFIG.load(deps.storage)?;
    Ok(ConfigResponse { config })
}

// Helper functions
fn validate_conditions(conditions: &[Condition]) -> Result<(), ContractError> {
    if conditions.is_empty() {
        return Err(ContractError::EmptyConditions);
    }

    for condition in conditions {
        // Validate condition fields
        if condition.target.is_empty() {
            return Err(ContractError::InvalidCondition {
                reason: "Target cannot be empty".to_string(),
            });
        }
        if condition.value.is_empty() {
            return Err(ContractError::InvalidCondition {
                reason: "Value cannot be empty".to_string(),
            });
        }
    }

    Ok(())
}

fn evaluate_condition(
    deps: Deps,
    player: &Addr,
    condition: &Condition,
) -> StdResult<ConditionResult> {
    match condition.condition_type {
        ConditionType::Achievement => evaluate_achievement_condition(deps, player, condition),
        ConditionType::AssetTrait => evaluate_asset_trait_condition(deps, player, condition),
        ConditionType::StampCount => evaluate_stamp_count_condition(deps, player, condition),
        ConditionType::GameHistory => evaluate_game_history_condition(deps, player, condition),
    }
}

fn evaluate_achievement_condition(
    deps: Deps,
    player: &Addr,
    condition: &Condition,
) -> StdResult<ConditionResult> {
    // Get ChimeraID contract address from config
    let config = CONFIG.load(deps.storage)?;
    
    // Query ChimeraID contract for player's stamps
    let query_msg = chimera_shared_types::ChimeraIdQueryMsg::GetStamps {
        player: player.to_string(),
        game_id: condition.source_game.clone(),
        pagination: None,
    };

    let query_request = QueryRequest::Wasm(WasmQuery::Smart {
        contract_addr: config.chimera_id_contract.to_string(),
        msg: to_json_binary(&query_msg)?,
    });

    match deps.querier.query::<StampsResponse>(&query_request) {
        Ok(stamps_response) => {
            // Filter stamps by achievement type
            let matching_stamps: Vec<&StampData> = stamps_response
                .stamps
                .iter()
                .filter(|stamp| stamp.achievement_type == condition.target)
                .collect();

            if matching_stamps.is_empty() {
                return Ok(ConditionResult {
                    condition_index: 0,
                    result: false,
                    actual_value: Some("0".to_string()),
                    error: None,
                });
            }

            // Apply operator logic
            let result = match condition.operator {
                Operator::Equals => {
                    matching_stamps.iter().any(|stamp| stamp.value == condition.value)
                }
                Operator::GreaterThan => {
                    if let Ok(condition_val) = condition.value.parse::<f64>() {
                        matching_stamps.iter().any(|stamp| {
                            stamp.value.parse::<f64>().map_or(false, |v| v > condition_val)
                        })
                    } else {
                        false
                    }
                }
                Operator::LessThan => {
                    if let Ok(condition_val) = condition.value.parse::<f64>() {
                        matching_stamps.iter().any(|stamp| {
                            stamp.value.parse::<f64>().map_or(false, |v| v < condition_val)
                        })
                    } else {
                        false
                    }
                }
                Operator::GreaterThanOrEqual => {
                    if let Ok(condition_val) = condition.value.parse::<f64>() {
                        matching_stamps.iter().any(|stamp| {
                            stamp.value.parse::<f64>().map_or(false, |v| v >= condition_val)
                        })
                    } else {
                        false
                    }
                }
                Operator::LessThanOrEqual => {
                    if let Ok(condition_val) = condition.value.parse::<f64>() {
                        matching_stamps.iter().any(|stamp| {
                            stamp.value.parse::<f64>().map_or(false, |v| v <= condition_val)
                        })
                    } else {
                        false
                    }
                }
                Operator::Contains => {
                    matching_stamps.iter().any(|stamp| stamp.value.contains(&condition.value))
                }
                Operator::HasAny => {
                    !matching_stamps.is_empty()
                }
                Operator::NotEquals => {
                    !matching_stamps.iter().any(|stamp| stamp.value == condition.value)
                }
            };

            let actual_value = if matching_stamps.is_empty() {
                "none".to_string()
            } else {
                matching_stamps[0].value.clone()
            };

            Ok(ConditionResult {
                condition_index: 0,
                result,
                actual_value: Some(actual_value),
                error: None,
            })
        }
        Err(err) => Ok(ConditionResult {
            condition_index: 0,
            result: false,
            actual_value: None,
            error: Some(format!("Failed to query ChimeraID: {}", err)),
        }),
    }
}

fn evaluate_asset_trait_condition(
    deps: Deps,
    player: &Addr,
    condition: &Condition,
) -> StdResult<ConditionResult> {
    // This would query asset registries and player inventories
    // Placeholder implementation
    Ok(ConditionResult {
        condition_index: 0,
        result: false,
        actual_value: Some("placeholder".to_string()),
        error: None,
    })
}

fn evaluate_stamp_count_condition(
    deps: Deps,
    player: &Addr,
    condition: &Condition,
) -> StdResult<ConditionResult> {
    // Get ChimeraID contract address from config
    let config = CONFIG.load(deps.storage)?;
    
    // Query ChimeraID contract for player's stamps
    let query_msg = chimera_shared_types::ChimeraIdQueryMsg::GetStamps {
        player: player.to_string(),
        game_id: condition.source_game.clone(),
        pagination: None,
    };

    let query_request = QueryRequest::Wasm(WasmQuery::Smart {
        contract_addr: config.chimera_id_contract.to_string(),
        msg: to_json_binary(&query_msg)?,
    });

    match deps.querier.query::<StampsResponse>(&query_request) {
        Ok(stamps_response) => {
            let stamp_count = if condition.target == "total" {
                stamps_response.stamps.len()
            } else {
                // Count stamps of specific achievement type
                stamps_response
                    .stamps
                    .iter()
                    .filter(|stamp| stamp.achievement_type == condition.target)
                    .count()
            };

            let result = if let Ok(condition_val) = condition.value.parse::<usize>() {
                match condition.operator {
                    Operator::Equals => stamp_count == condition_val,
                    Operator::GreaterThan => stamp_count > condition_val,
                    Operator::LessThan => stamp_count < condition_val,
                    Operator::GreaterThanOrEqual => stamp_count >= condition_val,
                    Operator::LessThanOrEqual => stamp_count <= condition_val,
                    _ => false,
                }
            } else {
                false
            };

            Ok(ConditionResult {
                condition_index: 0,
                result,
                actual_value: Some(stamp_count.to_string()),
                error: None,
            })
        }
        Err(err) => Ok(ConditionResult {
            condition_index: 0,
            result: false,
            actual_value: None,
            error: Some(format!("Failed to query ChimeraID: {}", err)),
        }),
    }
}

fn evaluate_game_history_condition(
    deps: Deps,
    player: &Addr,
    condition: &Condition,
) -> StdResult<ConditionResult> {
    // This would check player's game participation history
    // Placeholder implementation
    Ok(ConditionResult {
        condition_index: 0,
        result: false,
        actual_value: Some("placeholder".to_string()),
        error: None,
    })
}