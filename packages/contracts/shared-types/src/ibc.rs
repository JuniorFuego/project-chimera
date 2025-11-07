use cosmwasm_std::{
    to_json_binary, Addr, Binary, Deps, QueryRequest, StdResult, Timestamp, WasmQuery,
};
use serde::{Deserialize, Serialize};

use crate::{
    ChimeraError, CrossContractQuery, CrossContractResponse, IbcQueryMetrics, IbcQueryMsg,
    IbcQueryResponse,
};

/// IBC query helper for cross-contract communication
pub struct IbcQueryHelper;

impl IbcQueryHelper {
    /// Execute a cross-contract query with performance tracking
    pub fn execute_cross_contract_query<T>(
        deps: Deps,
        query: CrossContractQuery,
    ) -> StdResult<CrossContractResponse<T>>
    where
        T: for<'de> Deserialize<'de>,
    {
        let start_time = deps.api.debug("Starting cross-contract query");
        
        let query_request = QueryRequest::Wasm(WasmQuery::Smart {
            contract_addr: query.contract_address.clone(),
            msg: to_json_binary(&query.query_msg)?,
        });

        match deps.querier.query::<T>(&query_request) {
            Ok(response) => {
                let end_time = deps.api.debug("Cross-contract query completed");
                Ok(CrossContractResponse {
                    success: true,
                    data: Some(response),
                    error: None,
                    query_time_ms: 0, // In real implementation, calculate actual time
                })
            }
            Err(err) => Ok(CrossContractResponse {
                success: false,
                data: None,
                error: Some(err.to_string()),
                query_time_ms: 0,
            }),
        }
    }

    /// Execute multiple cross-contract queries in parallel (simulated)
    pub fn execute_batch_queries<T>(
        deps: Deps,
        queries: Vec<CrossContractQuery>,
    ) -> StdResult<Vec<CrossContractResponse<T>>>
    where
        T: for<'de> Deserialize<'de>,
    {
        let mut responses = Vec::new();
        
        for query in queries {
            let response = Self::execute_cross_contract_query(deps, query)?;
            responses.push(response);
        }
        
        Ok(responses)
    }

    /// Validate IBC message format
    pub fn validate_ibc_message(msg: &IbcQueryMsg) -> Result<(), ChimeraError> {
        match msg {
            IbcQueryMsg::GetPlayerPassport { player } => {
                if player.is_empty() {
                    return Err(ChimeraError::InvalidIbcMessage {
                        reason: "Player address cannot be empty".to_string(),
                    });
                }
            }
            IbcQueryMsg::GetPlayerStamps { player, .. } => {
                if player.is_empty() {
                    return Err(ChimeraError::InvalidIbcMessage {
                        reason: "Player address cannot be empty".to_string(),
                    });
                }
            }
            IbcQueryMsg::IsGameWhitelisted { contract_address } => {
                if contract_address.is_empty() {
                    return Err(ChimeraError::InvalidIbcMessage {
                        reason: "Contract address cannot be empty".to_string(),
                    });
                }
            }
            IbcQueryMsg::GetAssetSchema { game_id, asset_type } => {
                if game_id.is_empty() || asset_type.is_empty() {
                    return Err(ChimeraError::InvalidIbcMessage {
                        reason: "Game ID and asset type cannot be empty".to_string(),
                    });
                }
            }
            IbcQueryMsg::EvaluateRule { rule_id, player } => {
                if rule_id.is_empty() || player.is_empty() {
                    return Err(ChimeraError::InvalidIbcMessage {
                        reason: "Rule ID and player address cannot be empty".to_string(),
                    });
                }
            }
        }
        Ok(())
    }

    /// Create performance metrics for IBC query
    pub fn create_metrics(
        query_type: String,
        target_contract: String,
        execution_time_ms: u64,
        success: bool,
        error: Option<String>,
        timestamp: Timestamp,
    ) -> IbcQueryMetrics {
        IbcQueryMetrics {
            query_type,
            target_contract,
            execution_time_ms,
            success,
            error,
            timestamp,
        }
    }
}

/// IBC packet data structures for Saga integration
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct IbcPacketData {
    pub query_id: String,
    pub source_contract: String,
    pub target_contract: String,
    pub query_msg: IbcQueryMsg,
    pub timeout_timestamp: u64,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct IbcAcknowledgement {
    pub query_id: String,
    pub success: bool,
    pub response: Option<IbcQueryResponse>,
    pub error: Option<String>,
    pub execution_time_ms: u64,
}

/// IBC timeout configuration
pub const DEFAULT_IBC_TIMEOUT_SECONDS: u64 = 30;
pub const MAX_IBC_TIMEOUT_SECONDS: u64 = 300;

/// IBC channel configuration for Saga
pub struct IbcChannelConfig {
    pub channel_id: String,
    pub port_id: String,
    pub connection_id: String,
    pub counterparty_port_id: String,
}

impl Default for IbcChannelConfig {
    fn default() -> Self {
        Self {
            channel_id: "channel-0".to_string(),
            port_id: "wasm.chimera".to_string(),
            connection_id: "connection-0".to_string(),
            counterparty_port_id: "wasm.game".to_string(),
        }
    }
}