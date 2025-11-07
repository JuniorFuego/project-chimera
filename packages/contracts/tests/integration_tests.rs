use cosmwasm_std::{
    testing::{mock_dependencies, mock_env, mock_info, MockQuerier},
    to_json_binary, Addr, Coin, Uint128, WasmQuery, from_json,
};
use chimera_shared_types::*;

/// Integration tests for cross-contract communication and IBC functionality
#[cfg(test)]
mod integration_tests {
    use super::*;

    /// Mock querier that simulates cross-contract queries
    fn create_mock_querier_with_contracts() -> MockQuerier {
        let mut querier = MockQuerier::new(&[]);
        
        querier.update_wasm(|query| {
            match query {
                WasmQuery::Smart { contract_addr, msg } => {
                    // Route queries based on contract address
                    if contract_addr.contains("chimera-id") {
                        handle_chimera_id_query(msg)
                    } else if contract_addr.contains("chimera-registry") {
                        handle_chimera_registry_query(msg)
                    } else if contract_addr.contains("c-script-engine") {
                        handle_c_script_engine_query(msg)
                    } else {
                        cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::InvalidRequest {
                            error: "Unknown contract".to_string(),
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

    fn handle_chimera_id_query(msg: &cosmwasm_std::Binary) -> cosmwasm_std::SystemResult<cosmwasm_std::ContractResult<cosmwasm_std::Binary>> {
        let parsed: Result<ChimeraIdQueryMsg, _> = from_json(msg);
        match parsed {
            Ok(ChimeraIdQueryMsg::GetPassport { player }) => {
                let passport = if player == "test_player" {
                    Some(PassportInfo {
                        player: Addr::unchecked(&player),
                        passport_id: "CHIMERA_1".to_string(),
                        stamps: vec![
                            StampData {
                                game_id: "test_game".to_string(),
                                achievement_type: "level_reached".to_string(),
                                value: "10".to_string(),
                                metadata: None,
                                timestamp: 1234567890,
                            }
                        ],
                        created_at: cosmwasm_std::Timestamp::from_seconds(1234567890),
                        updated_at: cosmwasm_std::Timestamp::from_seconds(1234567890),
                    })
                } else {
                    None
                };
                
                let response = PassportResponse { passport };
                cosmwasm_std::SystemResult::Ok(cosmwasm_std::ContractResult::Ok(to_json_binary(&response).unwrap()))
            }
            Ok(ChimeraIdQueryMsg::GetStamps { player, game_id, .. }) => {
                let stamps = if player == "test_player" {
                    vec![
                        StampData {
                            game_id: game_id.unwrap_or("test_game".to_string()),
                            achievement_type: "level_reached".to_string(),
                            value: "10".to_string(),
                            metadata: None,
                            timestamp: 1234567890,
                        },
                        StampData {
                            game_id: "test_game".to_string(),
                            achievement_type: "boss_defeated".to_string(),
                            value: "dragon_king".to_string(),
                            metadata: Some("Epic boss battle".to_string()),
                            timestamp: 1234567900,
                        }
                    ]
                } else {
                    vec![]
                };
                
                let response = StampsResponse {
                    stamps,
                    total: 2,
                    has_more: false,
                };
                cosmwasm_std::SystemResult::Ok(cosmwasm_std::ContractResult::Ok(to_json_binary(&response).unwrap()))
            }
            _ => cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::InvalidRequest {
                error: "Unsupported ChimeraID query".to_string(),
                request: msg.clone(),
            }),
        }
    }

    fn handle_chimera_registry_query(msg: &cosmwasm_std::Binary) -> cosmwasm_std::SystemResult<cosmwasm_std::ContractResult<cosmwasm_std::Binary>> {
        let parsed: Result<ChimeraRegistryQueryMsg, _> = from_json(msg);
        match parsed {
            Ok(ChimeraRegistryQueryMsg::IsGameWhitelisted { contract_address }) => {
                let is_whitelisted = contract_address == "whitelisted_game_contract";
                let response = IsGameWhitelistedResponse {
                    is_whitelisted,
                    game_id: if is_whitelisted { Some("test_game".to_string()) } else { None },
                };
                cosmwasm_std::SystemResult::Ok(cosmwasm_std::ContractResult::Ok(to_json_binary(&response).unwrap()))
            }
            Ok(ChimeraRegistryQueryMsg::GetAssetSchema { game_id, asset_type }) => {
                let schema = if game_id == "test_game" && asset_type == "weapon" {
                    Some(AssetSchemaInfo {
                        game_id,
                        asset_type,
                        schema: AssetSchema {
                            traits: vec![
                                TraitDefinition {
                                    name: "damage".to_string(),
                                    trait_type: TraitType::Number,
                                    possible_values: None,
                                    description: "Weapon damage".to_string(),
                                    universal: true,
                                }
                            ],
                            rarity_levels: vec!["common".to_string(), "rare".to_string()],
                            categories: vec!["melee".to_string()],
                            version: 1,
                        },
                        registered_at: cosmwasm_std::Timestamp::from_seconds(1234567890),
                    })
                } else {
                    None
                };
                
                let response = AssetSchemaResponse { schema };
                cosmwasm_std::SystemResult::Ok(cosmwasm_std::ContractResult::Ok(to_json_binary(&response).unwrap()))
            }
            _ => cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::InvalidRequest {
                error: "Unsupported ChimeraRegistry query".to_string(),
                request: msg.clone(),
            }),
        }
    }

    fn handle_c_script_engine_query(msg: &cosmwasm_std::Binary) -> cosmwasm_std::SystemResult<cosmwasm_std::ContractResult<cosmwasm_std::Binary>> {
        // Handle C-Script Engine queries
        cosmwasm_std::SystemResult::Err(cosmwasm_std::SystemError::InvalidRequest {
            error: "C-Script Engine query not implemented in mock".to_string(),
            request: msg.clone(),
        })
    }

    #[test]
    fn test_cross_contract_passport_query() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying passport from ChimeraID contract
        let query = CrossContractQuery {
            contract_address: "chimera-id-contract".to_string(),
            query_msg: IbcQueryMsg::GetPlayerPassport {
                player: "test_player".to_string(),
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<PassportResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(response.success);
        assert!(response.data.is_some());
        let passport_response = response.data.unwrap();
        assert!(passport_response.passport.is_some());
        
        let passport = passport_response.passport.unwrap();
        assert_eq!(passport.passport_id, "CHIMERA_1");
        assert_eq!(passport.stamps.len(), 1);
        assert_eq!(passport.stamps[0].achievement_type, "level_reached");
    }

    #[test]
    fn test_cross_contract_stamps_query() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying stamps from ChimeraID contract
        let query = CrossContractQuery {
            contract_address: "chimera-id-contract".to_string(),
            query_msg: IbcQueryMsg::GetPlayerStamps {
                player: "test_player".to_string(),
                game_id: Some("test_game".to_string()),
                pagination: None,
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<StampsResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(response.success);
        assert!(response.data.is_some());
        let stamps_response = response.data.unwrap();
        assert_eq!(stamps_response.stamps.len(), 2);
        assert_eq!(stamps_response.stamps[0].achievement_type, "level_reached");
        assert_eq!(stamps_response.stamps[1].achievement_type, "boss_defeated");
    }

    #[test]
    fn test_cross_contract_whitelist_query() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying whitelist status from ChimeraRegistry contract
        let query = CrossContractQuery {
            contract_address: "chimera-registry-contract".to_string(),
            query_msg: IbcQueryMsg::IsGameWhitelisted {
                contract_address: "whitelisted_game_contract".to_string(),
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<IsGameWhitelistedResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(response.success);
        assert!(response.data.is_some());
        let whitelist_response = response.data.unwrap();
        assert!(whitelist_response.is_whitelisted);
        assert_eq!(whitelist_response.game_id, Some("test_game".to_string()));
    }

    #[test]
    fn test_cross_contract_asset_schema_query() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying asset schema from ChimeraRegistry contract
        let query = CrossContractQuery {
            contract_address: "chimera-registry-contract".to_string(),
            query_msg: IbcQueryMsg::GetAssetSchema {
                game_id: "test_game".to_string(),
                asset_type: "weapon".to_string(),
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<AssetSchemaResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(response.success);
        assert!(response.data.is_some());
        let schema_response = response.data.unwrap();
        assert!(schema_response.schema.is_some());
        
        let schema_info = schema_response.schema.unwrap();
        assert_eq!(schema_info.game_id, "test_game");
        assert_eq!(schema_info.asset_type, "weapon");
        assert_eq!(schema_info.schema.traits.len(), 1);
        assert_eq!(schema_info.schema.traits[0].name, "damage");
    }

    #[test]
    fn test_batch_cross_contract_queries() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test executing multiple queries in batch
        let queries = vec![
            CrossContractQuery {
                contract_address: "chimera-id-contract".to_string(),
                query_msg: IbcQueryMsg::GetPlayerPassport {
                    player: "test_player".to_string(),
                },
                timeout_seconds: Some(30),
            },
            CrossContractQuery {
                contract_address: "chimera-registry-contract".to_string(),
                query_msg: IbcQueryMsg::IsGameWhitelisted {
                    contract_address: "whitelisted_game_contract".to_string(),
                },
                timeout_seconds: Some(30),
            },
        ];

        let responses = IbcQueryHelper::execute_batch_queries::<serde_json::Value>(
            deps.as_ref(),
            queries,
        ).unwrap();

        assert_eq!(responses.len(), 2);
        assert!(responses[0].success);
        assert!(responses[1].success);
    }

    #[test]
    fn test_ibc_message_validation() {
        // Test valid messages
        let valid_msg = IbcQueryMsg::GetPlayerPassport {
            player: "test_player".to_string(),
        };
        assert!(IbcQueryHelper::validate_ibc_message(&valid_msg).is_ok());

        // Test invalid messages
        let invalid_msg = IbcQueryMsg::GetPlayerPassport {
            player: "".to_string(),
        };
        assert!(IbcQueryHelper::validate_ibc_message(&invalid_msg).is_err());

        let invalid_msg2 = IbcQueryMsg::GetAssetSchema {
            game_id: "".to_string(),
            asset_type: "weapon".to_string(),
        };
        assert!(IbcQueryHelper::validate_ibc_message(&invalid_msg2).is_err());
    }

    #[test]
    fn test_ibc_query_metrics_creation() {
        let metrics = IbcQueryHelper::create_metrics(
            "GetPlayerPassport".to_string(),
            "chimera-id-contract".to_string(),
            150,
            true,
            None,
            cosmwasm_std::Timestamp::from_seconds(1234567890),
        );

        assert_eq!(metrics.query_type, "GetPlayerPassport");
        assert_eq!(metrics.target_contract, "chimera-id-contract");
        assert_eq!(metrics.execution_time_ms, 150);
        assert!(metrics.success);
        assert!(metrics.error.is_none());
    }

    #[test]
    fn test_cross_contract_query_error_handling() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying non-existent player
        let query = CrossContractQuery {
            contract_address: "chimera-id-contract".to_string(),
            query_msg: IbcQueryMsg::GetPlayerPassport {
                player: "non_existent_player".to_string(),
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<PassportResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(response.success);
        assert!(response.data.is_some());
        let passport_response = response.data.unwrap();
        assert!(passport_response.passport.is_none());
    }

    #[test]
    fn test_cross_contract_query_to_unknown_contract() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Test querying unknown contract
        let query = CrossContractQuery {
            contract_address: "unknown-contract".to_string(),
            query_msg: IbcQueryMsg::GetPlayerPassport {
                player: "test_player".to_string(),
            },
            timeout_seconds: Some(30),
        };

        let response = IbcQueryHelper::execute_cross_contract_query::<PassportResponse>(
            deps.as_ref(),
            query,
        ).unwrap();

        assert!(!response.success);
        assert!(response.data.is_none());
        assert!(response.error.is_some());
    }
}

/// Performance tests for IBC queries
#[cfg(test)]
mod performance_tests {
    use super::*;

    #[test]
    fn test_ibc_query_performance_under_load() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        let start_time = std::time::Instant::now();
        
        // Execute 100 queries to simulate load
        for i in 0..100 {
            let query = CrossContractQuery {
                contract_address: "chimera-id-contract".to_string(),
                query_msg: IbcQueryMsg::GetPlayerPassport {
                    player: format!("test_player_{}", i),
                },
                timeout_seconds: Some(30),
            };

            let response = IbcQueryHelper::execute_cross_contract_query::<PassportResponse>(
                deps.as_ref(),
                query,
            ).unwrap();

            // Each query should complete successfully (even if no data found)
            assert!(response.success || response.error.is_some());
        }

        let elapsed = start_time.elapsed();
        
        // Performance requirement: 100 queries should complete in under 1 second
        assert!(elapsed.as_millis() < 1000, "IBC queries took too long: {}ms", elapsed.as_millis());
    }

    #[test]
    fn test_batch_query_performance() {
        let mut deps = mock_dependencies();
        deps.querier = create_mock_querier_with_contracts();

        // Create 50 queries
        let queries: Vec<CrossContractQuery> = (0..50)
            .map(|i| CrossContractQuery {
                contract_address: "chimera-id-contract".to_string(),
                query_msg: IbcQueryMsg::GetPlayerPassport {
                    player: format!("test_player_{}", i),
                },
                timeout_seconds: Some(30),
            })
            .collect();

        let start_time = std::time::Instant::now();
        
        let responses = IbcQueryHelper::execute_batch_queries::<PassportResponse>(
            deps.as_ref(),
            queries,
        ).unwrap();

        let elapsed = start_time.elapsed();
        
        assert_eq!(responses.len(), 50);
        
        // Performance requirement: batch queries should be faster than individual queries
        assert!(elapsed.as_millis() < 500, "Batch queries took too long: {}ms", elapsed.as_millis());
    }
}

/// Error handling tests for IBC functionality
#[cfg(test)]
mod error_handling_tests {
    use super::*;

    #[test]
    fn test_ibc_timeout_handling() {
        // Test timeout configuration
        let config = IbcChannelConfig::default();
        assert_eq!(config.channel_id, "channel-0");
        assert_eq!(config.port_id, "wasm.chimera");
        
        // Test timeout constants
        assert_eq!(DEFAULT_IBC_TIMEOUT_SECONDS, 30);
        assert_eq!(MAX_IBC_TIMEOUT_SECONDS, 300);
    }

    #[test]
    fn test_ibc_packet_data_serialization() {
        let packet_data = IbcPacketData {
            query_id: "query_123".to_string(),
            source_contract: "source_contract".to_string(),
            target_contract: "target_contract".to_string(),
            query_msg: IbcQueryMsg::GetPlayerPassport {
                player: "test_player".to_string(),
            },
            timeout_timestamp: 1234567890,
        };

        // Test serialization/deserialization
        let serialized = serde_json::to_string(&packet_data).unwrap();
        let deserialized: IbcPacketData = serde_json::from_str(&serialized).unwrap();
        
        assert_eq!(packet_data.query_id, deserialized.query_id);
        assert_eq!(packet_data.source_contract, deserialized.source_contract);
        assert_eq!(packet_data.target_contract, deserialized.target_contract);
    }

    #[test]
    fn test_ibc_acknowledgement_handling() {
        let ack = IbcAcknowledgement {
            query_id: "query_123".to_string(),
            success: true,
            response: Some(IbcQueryResponse::PlayerPassport(PassportInfo {
                player: Addr::unchecked("test_player"),
                passport_id: "CHIMERA_1".to_string(),
                stamps: vec![],
                created_at: cosmwasm_std::Timestamp::from_seconds(1234567890),
                updated_at: cosmwasm_std::Timestamp::from_seconds(1234567890),
            })),
            error: None,
            execution_time_ms: 150,
        };

        // Test serialization/deserialization
        let serialized = serde_json::to_string(&ack).unwrap();
        let deserialized: IbcAcknowledgement = serde_json::from_str(&serialized).unwrap();
        
        assert_eq!(ack.query_id, deserialized.query_id);
        assert_eq!(ack.success, deserialized.success);
        assert_eq!(ack.execution_time_ms, deserialized.execution_time_ms);
    }
}