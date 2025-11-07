use cosmwasm_std::testing::{mock_dependencies, mock_env, mock_info};
use cosmwasm_std::{coins, from_json, Addr, Timestamp};

use crate::contract::{execute, instantiate, query};
use crate::msg::{
    ConfigResponse, ExecuteMsg, InstantiateMsg, QueryMsg, RuleEvaluationResponse, RuleResponse,
    RulesListResponse,
};
use chimera_shared_types::{
    Condition, ConditionType, CScriptEngineConfig, LogicalOperator, Operator, PaginationParams,
};

const ADMIN: &str = "admin";
const USER: &str = "user";
const GAME_ID: &str = "test_game";
const RULE_ID: &str = "test_rule";

fn default_config() -> CScriptEngineConfig {
    CScriptEngineConfig {
        admin: Addr::unchecked(ADMIN),
        max_conditions_per_rule: 10,
        rule_creation_fee: None,
    }
}

fn sample_conditions() -> Vec<Condition> {
    vec![
        Condition {
            condition_type: ConditionType::Achievement,
            target: "level_reached".to_string(),
            operator: Operator::GreaterThan,
            value: "10".to_string(),
            source_game: Some("source_game".to_string()),
            logical_operator: Some(LogicalOperator::And),
        },
        Condition {
            condition_type: ConditionType::StampCount,
            target: "boss_defeated".to_string(),
            operator: Operator::GreaterThanOrEqual,
            value: "1".to_string(),
            source_game: None,
            logical_operator: None,
        },
    ]
}

#[test]
fn test_instantiate() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    let msg = InstantiateMsg {
        config: default_config(),
    };

    let res = instantiate(deps.as_mut(), env, info, msg).unwrap();
    assert_eq!(res.attributes.len(), 3);
    assert_eq!(res.attributes[0].value, "instantiate");
    assert_eq!(res.attributes[1].value, ADMIN);
    assert_eq!(res.attributes[2].value, "10");
}

#[test]
fn test_create_rule_success() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rule
    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };

    let res = execute(deps.as_mut(), env, info, create_msg).unwrap();
    assert_eq!(res.attributes.len(), 4);
    assert_eq!(res.attributes[0].value, "create_rule");
    assert_eq!(res.attributes[1].value, RULE_ID);
    assert_eq!(res.attributes[2].value, GAME_ID);
    assert_eq!(res.attributes[3].value, ADMIN);
}

#[test]
fn test_create_rule_duplicate_fails() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rule first time
    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg.clone()).unwrap();

    // Try to create same rule again
    let err = execute(deps.as_mut(), env, info, create_msg).unwrap_err();
    assert!(err.to_string().contains("Rule already exists"));
}

#[test]
fn test_create_rule_too_many_conditions() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract with low max conditions
    let instantiate_msg = InstantiateMsg {
        config: CScriptEngineConfig {
            admin: Addr::unchecked(ADMIN),
            max_conditions_per_rule: 1,
            rule_creation_fee: None,
        },
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Try to create rule with too many conditions
    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(), // This has 2 conditions, but max is 1
    };

    let err = execute(deps.as_mut(), env, info, create_msg).unwrap_err();
    assert!(err.to_string().contains("Too many conditions"));
}

#[test]
fn test_create_rule_empty_conditions() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Try to create rule with empty conditions
    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: vec![],
    };

    let err = execute(deps.as_mut(), env, info, create_msg).unwrap_err();
    assert!(err.to_string().contains("Empty conditions"));
}

#[test]
fn test_create_rule_invalid_condition() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Try to create rule with invalid condition (empty target)
    let invalid_conditions = vec![Condition {
        condition_type: ConditionType::Achievement,
        target: "".to_string(), // Empty target
        operator: Operator::Equals,
        value: "test".to_string(),
        source_game: None,
        logical_operator: None,
    }];

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: invalid_conditions,
    };

    let err = execute(deps.as_mut(), env, info, create_msg).unwrap_err();
    assert!(err.to_string().contains("Target cannot be empty"));
}

#[test]
fn test_update_rule_success() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Update rule
    let update_msg = ExecuteMsg::UpdateRule {
        rule_id: RULE_ID.to_string(),
        name: Some("Updated Rule".to_string()),
        description: Some("Updated description".to_string()),
        conditions: None,
    };

    let res = execute(deps.as_mut(), env, info, update_msg).unwrap();
    assert_eq!(res.attributes.len(), 3);
    assert_eq!(res.attributes[0].value, "update_rule");
    assert_eq!(res.attributes[1].value, RULE_ID);
}

#[test]
fn test_deactivate_rule_success() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Deactivate rule
    let deactivate_msg = ExecuteMsg::DeactivateRule {
        rule_id: RULE_ID.to_string(),
    };

    let res = execute(deps.as_mut(), env, info, deactivate_msg).unwrap();
    assert_eq!(res.attributes.len(), 3);
    assert_eq!(res.attributes[0].value, "deactivate_rule");
    assert_eq!(res.attributes[1].value, RULE_ID);
}

#[test]
fn test_deactivate_already_inactive_rule() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Deactivate rule first time
    let deactivate_msg = ExecuteMsg::DeactivateRule {
        rule_id: RULE_ID.to_string(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), deactivate_msg.clone()).unwrap();

    // Try to deactivate again
    let err = execute(deps.as_mut(), env, info, deactivate_msg).unwrap_err();
    assert!(err.to_string().contains("Rule already inactive"));
}

#[test]
fn test_reactivate_rule_success() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Deactivate rule
    let deactivate_msg = ExecuteMsg::DeactivateRule {
        rule_id: RULE_ID.to_string(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), deactivate_msg).unwrap();

    // Reactivate rule
    let reactivate_msg = ExecuteMsg::ReactivateRule {
        rule_id: RULE_ID.to_string(),
    };

    let res = execute(deps.as_mut(), env, info, reactivate_msg).unwrap();
    assert_eq!(res.attributes.len(), 3);
    assert_eq!(res.attributes[0].value, "reactivate_rule");
    assert_eq!(res.attributes[1].value, RULE_ID);
}

#[test]
fn test_reactivate_already_active_rule() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Try to reactivate already active rule
    let reactivate_msg = ExecuteMsg::ReactivateRule {
        rule_id: RULE_ID.to_string(),
    };

    let err = execute(deps.as_mut(), env, info, reactivate_msg).unwrap_err();
    assert!(err.to_string().contains("Rule already active"));
}

#[test]
fn test_query_get_rule() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info, create_msg).unwrap();

    // Query rule
    let query_msg = QueryMsg::GetRule {
        rule_id: RULE_ID.to_string(),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let rule_response: RuleResponse = from_json(&res).unwrap();
    
    assert!(rule_response.rule.is_some());
    let rule = rule_response.rule.unwrap();
    assert_eq!(rule.rule_id, RULE_ID);
    assert_eq!(rule.game_id, GAME_ID);
    assert_eq!(rule.name, "Test Rule");
    assert_eq!(rule.description, "A test rule for validation");
    assert_eq!(rule.conditions.len(), 2);
    assert!(rule.active);
}

#[test]
fn test_query_get_nonexistent_rule() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info, instantiate_msg).unwrap();

    // Query nonexistent rule
    let query_msg = QueryMsg::GetRule {
        rule_id: "nonexistent".to_string(),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let rule_response: RuleResponse = from_json(&res).unwrap();
    
    assert!(rule_response.rule.is_none());
}

#[test]
fn test_query_list_rules() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create multiple rules
    for i in 0..3 {
        let create_msg = ExecuteMsg::CreateRule {
            rule_id: format!("rule_{}", i),
            game_id: GAME_ID.to_string(),
            name: format!("Test Rule {}", i),
            description: format!("Test rule {} description", i),
            conditions: sample_conditions(),
        };
        execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();
    }

    // Query rules for game
    let query_msg = QueryMsg::ListRules {
        game_id: GAME_ID.to_string(),
        pagination: None,
        active_only: None,
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let rules_response: RulesListResponse = from_json(&res).unwrap();
    
    assert_eq!(rules_response.rules.len(), 3);
    assert_eq!(rules_response.total, 3);
    assert!(!rules_response.has_more);
}

#[test]
fn test_query_list_rules_active_only() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rules
    for i in 0..3 {
        let create_msg = ExecuteMsg::CreateRule {
            rule_id: format!("rule_{}", i),
            game_id: GAME_ID.to_string(),
            name: format!("Test Rule {}", i),
            description: format!("Test rule {} description", i),
            conditions: sample_conditions(),
        };
        execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();
    }

    // Deactivate one rule
    let deactivate_msg = ExecuteMsg::DeactivateRule {
        rule_id: "rule_1".to_string(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), deactivate_msg).unwrap();

    // Query active rules only
    let query_msg = QueryMsg::ListRules {
        game_id: GAME_ID.to_string(),
        pagination: None,
        active_only: Some(true),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let rules_response: RulesListResponse = from_json(&res).unwrap();
    
    assert_eq!(rules_response.rules.len(), 2); // Only active rules
    assert_eq!(rules_response.total, 3); // Total includes inactive
}

#[test]
fn test_query_evaluate_rule_inactive() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate and create rule
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Test Rule".to_string(),
        description: "A test rule for validation".to_string(),
        conditions: sample_conditions(),
    };
    execute(deps.as_mut(), env.clone(), info.clone(), create_msg).unwrap();

    // Deactivate rule
    let deactivate_msg = ExecuteMsg::DeactivateRule {
        rule_id: RULE_ID.to_string(),
    };
    execute(deps.as_mut(), env.clone(), info, deactivate_msg).unwrap();

    // Try to evaluate inactive rule
    let query_msg = QueryMsg::EvaluateRule {
        rule_id: RULE_ID.to_string(),
        player: USER.to_string(),
    };

    let err = query(deps.as_ref(), env, query_msg).unwrap_err();
    assert!(err.to_string().contains("Rule is not active"));
}

#[test]
fn test_query_get_config() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let config = default_config();
    let instantiate_msg = InstantiateMsg {
        config: config.clone(),
    };
    instantiate(deps.as_mut(), env.clone(), info, instantiate_msg).unwrap();

    // Query config
    let query_msg = QueryMsg::GetConfig {};

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let config_response: ConfigResponse = from_json(&res).unwrap();
    
    assert_eq!(config_response.config.admin, config.admin);
    assert_eq!(config_response.config.max_conditions_per_rule, config.max_conditions_per_rule);
}

#[test]
fn test_update_config_success() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Update config
    let new_config = CScriptEngineConfig {
        admin: Addr::unchecked("new_admin"),
        max_conditions_per_rule: 20,
        rule_creation_fee: Some(cosmwasm_std::coin(100, "utoken")),
    };

    let update_msg = ExecuteMsg::UpdateConfig {
        config: new_config.clone(),
    };

    let res = execute(deps.as_mut(), env, info, update_msg).unwrap();
    assert_eq!(res.attributes.len(), 2);
    assert_eq!(res.attributes[0].value, "update_config");
    assert_eq!(res.attributes[1].value, ADMIN);
}

#[test]
fn test_update_config_unauthorized() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let admin_info = mock_info(ADMIN, &[]);
    let user_info = mock_info(USER, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), admin_info, instantiate_msg).unwrap();

    // Try to update config as non-admin
    let new_config = CScriptEngineConfig {
        admin: Addr::unchecked("new_admin"),
        max_conditions_per_rule: 20,
        rule_creation_fee: None,
    };

    let update_msg = ExecuteMsg::UpdateConfig {
        config: new_config,
    };

    let err = execute(deps.as_mut(), env, user_info, update_msg).unwrap_err();
    assert!(err.to_string().contains("Unauthorized"));
}

#[test]
fn test_logical_operators_and() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rule with AND logic
    let conditions = vec![
        Condition {
            condition_type: ConditionType::Achievement,
            target: "level_reached".to_string(),
            operator: Operator::GreaterThan,
            value: "10".to_string(),
            source_game: None,
            logical_operator: Some(LogicalOperator::And),
        },
        Condition {
            condition_type: ConditionType::StampCount,
            target: "boss_defeated".to_string(),
            operator: Operator::GreaterThan,
            value: "0".to_string(),
            source_game: None,
            logical_operator: None,
        },
    ];

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "AND Logic Rule".to_string(),
        description: "Rule with AND logic".to_string(),
        conditions,
    };
    execute(deps.as_mut(), env.clone(), info, create_msg).unwrap();

    // Evaluate rule (this will use placeholder logic for now)
    let query_msg = QueryMsg::EvaluateRule {
        rule_id: RULE_ID.to_string(),
        player: USER.to_string(),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let evaluation_response: RuleEvaluationResponse = from_json(&res).unwrap();
    
    // Verify structure (actual evaluation logic is placeholder)
    assert_eq!(evaluation_response.result.rule_id, RULE_ID);
    assert_eq!(evaluation_response.result.player, Addr::unchecked(USER));
    assert_eq!(evaluation_response.result.condition_results.len(), 2);
}

#[test]
fn test_logical_operators_or() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rule with OR logic
    let conditions = vec![
        Condition {
            condition_type: ConditionType::Achievement,
            target: "level_reached".to_string(),
            operator: Operator::GreaterThan,
            value: "50".to_string(),
            source_game: None,
            logical_operator: Some(LogicalOperator::Or),
        },
        Condition {
            condition_type: ConditionType::Achievement,
            target: "special_achievement".to_string(),
            operator: Operator::Equals,
            value: "unlocked".to_string(),
            source_game: None,
            logical_operator: None,
        },
    ];

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "OR Logic Rule".to_string(),
        description: "Rule with OR logic".to_string(),
        conditions,
    };
    execute(deps.as_mut(), env.clone(), info, create_msg).unwrap();

    // Evaluate rule
    let query_msg = QueryMsg::EvaluateRule {
        rule_id: RULE_ID.to_string(),
        player: USER.to_string(),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let evaluation_response: RuleEvaluationResponse = from_json(&res).unwrap();
    
    // Verify structure
    assert_eq!(evaluation_response.result.rule_id, RULE_ID);
    assert_eq!(evaluation_response.result.condition_results.len(), 2);
}

#[test]
fn test_complex_condition_types() {
    let mut deps = mock_dependencies();
    let env = mock_env();
    let info = mock_info(ADMIN, &[]);

    // Instantiate contract
    let instantiate_msg = InstantiateMsg {
        config: default_config(),
    };
    instantiate(deps.as_mut(), env.clone(), info.clone(), instantiate_msg).unwrap();

    // Create rule with all condition types
    let conditions = vec![
        Condition {
            condition_type: ConditionType::Achievement,
            target: "level_reached".to_string(),
            operator: Operator::GreaterThan,
            value: "10".to_string(),
            source_game: Some("game1".to_string()),
            logical_operator: Some(LogicalOperator::And),
        },
        Condition {
            condition_type: ConditionType::AssetTrait,
            target: "rarity".to_string(),
            operator: Operator::Equals,
            value: "legendary".to_string(),
            source_game: Some("game2".to_string()),
            logical_operator: Some(LogicalOperator::And),
        },
        Condition {
            condition_type: ConditionType::StampCount,
            target: "boss_defeated".to_string(),
            operator: Operator::GreaterThanOrEqual,
            value: "5".to_string(),
            source_game: None,
            logical_operator: Some(LogicalOperator::Or),
        },
        Condition {
            condition_type: ConditionType::GameHistory,
            target: "games_played".to_string(),
            operator: Operator::Contains,
            value: "rpg_game".to_string(),
            source_game: None,
            logical_operator: None,
        },
    ];

    let create_msg = ExecuteMsg::CreateRule {
        rule_id: RULE_ID.to_string(),
        game_id: GAME_ID.to_string(),
        name: "Complex Rule".to_string(),
        description: "Rule with all condition types".to_string(),
        conditions,
    };
    execute(deps.as_mut(), env.clone(), info, create_msg).unwrap();

    // Evaluate rule
    let query_msg = QueryMsg::EvaluateRule {
        rule_id: RULE_ID.to_string(),
        player: USER.to_string(),
    };

    let res = query(deps.as_ref(), env, query_msg).unwrap();
    let evaluation_response: RuleEvaluationResponse = from_json(&res).unwrap();
    
    // Verify all condition types are handled
    assert_eq!(evaluation_response.result.condition_results.len(), 4);
    
    // Verify each condition type was processed
    let condition_results = &evaluation_response.result.condition_results;
    assert_eq!(condition_results[0].condition_index, 0);
    assert_eq!(condition_results[1].condition_index, 1);
    assert_eq!(condition_results[2].condition_index, 2);
    assert_eq!(condition_results[3].condition_index, 3);
}