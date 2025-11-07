use cosmwasm_schema::{cw_serde, QueryResponses};
use chimera_shared_types::{
    Condition, CScriptEngineConfig, PaginationParams, Rule, RuleEvaluationResult,
};

#[cw_serde]
pub struct InstantiateMsg {
    pub config: CScriptEngineConfig,
}

#[cw_serde]
pub enum ExecuteMsg {
    /// Create a new rule with conditions
    CreateRule {
        rule_id: String,
        game_id: String,
        name: String,
        description: String,
        conditions: Vec<Condition>,
    },
    /// Update an existing rule's conditions
    UpdateRule {
        rule_id: String,
        name: Option<String>,
        description: Option<String>,
        conditions: Option<Vec<Condition>>,
    },
    /// Deactivate a rule (soft delete)
    DeactivateRule {
        rule_id: String,
    },
    /// Reactivate a previously deactivated rule
    ReactivateRule {
        rule_id: String,
    },
    /// Update contract configuration (admin only)
    UpdateConfig {
        config: CScriptEngineConfig,
    },
}

#[cw_serde]
#[derive(QueryResponses)]
pub enum QueryMsg {
    /// Evaluate a rule for a specific player
    #[returns(RuleEvaluationResponse)]
    EvaluateRule {
        rule_id: String,
        player: String,
    },
    /// Get rule details
    #[returns(RuleResponse)]
    GetRule {
        rule_id: String,
    },
    /// List rules for a game
    #[returns(RulesListResponse)]
    ListRules {
        game_id: String,
        pagination: Option<PaginationParams>,
        active_only: Option<bool>,
    },
    /// List all rules (admin only)
    #[returns(RulesListResponse)]
    ListAllRules {
        pagination: Option<PaginationParams>,
        active_only: Option<bool>,
    },
    /// Get contract configuration
    #[returns(ConfigResponse)]
    GetConfig {},
}

// Response types
#[cw_serde]
pub struct RuleEvaluationResponse {
    pub result: RuleEvaluationResult,
}

#[cw_serde]
pub struct RuleResponse {
    pub rule: Option<Rule>,
}

#[cw_serde]
pub struct RulesListResponse {
    pub rules: Vec<Rule>,
    pub total: u64,
    pub has_more: bool,
}

#[cw_serde]
pub struct ConfigResponse {
    pub config: CScriptEngineConfig,
}