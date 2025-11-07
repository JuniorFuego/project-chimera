#[cfg(test)]
mod tests {
    use super::*;
    use chimera_shared_types::{AssetSchema, GameMetadata, TraitDefinition, TraitType};
    use cosmwasm_std::testing::{mock_dependencies, mock_env, mock_info};
    use cosmwasm_std::{coins, from_json, Addr, Coin, Uint128};

    // Test helpers
    fn mock_instantiate_msg() -> InstantiateMsg {
        InstantiateMsg {
            admin: "admin".to_string(),
            registration_fee: Some(Coin {
                denom: "uatom".to_string(),
                amount: Uint128::new(1000),
            }),
        }
    }

    fn mock_game_metadata() -> GameMetadata {
        GameMetadata {
            name: "Test Game".to_string(),
            description: "A test game for unit testing".to_string(),
            version: "1.0.0".to_string(),
            website: Some("https://testgame.com".to_string()),
            logo_url: Some("https://testgame.com/logo.png".to_string()),
        }
    }

    fn mock_asset_schema() -> AssetSchema {
        AssetSchema {
            traits: vec![
                TraitDefinition {
                    name: "damage".to_string(),
                    trait_type: TraitType::Number,
                    possible_values: None,
                    description: "Weapon damage value".to_string(),
                    universal: true,
                },
                TraitDefinition {
                    name: "element".to_string(),
                    trait_type: TraitType::Enum,
                    possible_values: Some(vec!["fire".to_string(), "water".to_string(), "earth".to_string()]),
                    description: "Elemental affinity".to_string(),
                    universal: true,
                },
            ],
            rarity_levels: vec!["common".to_string(), "rare".to_string(), "epic".to_string()],
            categories: vec!["weapon".to_string(), "armor".to_string()],
            version: 1,
        }
    }

    #[test]
    fn test_instantiate_success() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        let info = mock_info("creator", &[]);
        let msg = mock_instantiate_msg();

        let res = instantiate(deps.as_mut(), env, info, msg).unwrap();

        assert_eq!(res.attributes.len(), 4);
        assert_eq!(res.attributes[0].key, "method");
        assert_eq!(res.attributes[0].value, "instantiate");

        // Verify config was saved
        let config = CONFIG.load(&deps.storage).unwrap();
        assert_eq!(config.admin, Addr::unchecked("admin"));
        assert_eq!(
            config.registration_fee,
            Some(Coin {
                denom: "uatom".to_string(),
                amount: Uint128::new(1000),
            })
        );
    }

    #[test]
    fn test_register_game_success() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate contract
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        // Register game as admin
        let info = mock_info("admin", &[]);
        let msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };

        let res = execute(deps.as_mut(), env.clone(), info, msg).unwrap();

        // Check response
        assert_eq!(res.events.len(), 1);
        assert_eq!(res.events[0].ty, "game_registered");
        
        // Verify game was stored
        let game = GAMES.load(&deps.storage, "test_game").unwrap();
        assert_eq!(game.game_id, "test_game");
        assert_eq!(game.contract_address, Addr::unchecked("game_contract"));
        assert!(game.active);

        // Verify whitelist entry
        let whitelisted_game = CONTRACT_WHITELIST.load(&deps.storage, "game_contract").unwrap();
        assert_eq!(whitelisted_game, "test_game");
    }

    #[test]
    fn test_register_game_unauthorized() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate contract
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        // Try to register game as non-admin
        let info = mock_info("not_admin", &[]);
        let msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };

        let err = execute(deps.as_mut(), env, info, msg).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(ChimeraError::AdminOnly)));
    }

    #[test]
    fn test_register_game_already_exists() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register first game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let info = mock_info("admin", &[]);
        let msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), info.clone(), msg).unwrap();

        // Try to register same game again
        let msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract2".to_string(),
            metadata: mock_game_metadata(),
        };

        let err = execute(deps.as_mut(), env, info, msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::GameAlreadyRegistered { .. })
        ));
    }

    #[test]
    fn test_register_asset_schema_success() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_game_msg).unwrap();

        // Register asset schema as admin
        let info = mock_info("admin", &[]);
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: mock_asset_schema(),
        };

        let res = execute(deps.as_mut(), env, info, msg).unwrap();

        // Check response
        assert_eq!(res.events.len(), 1);
        assert_eq!(res.events[0].ty, "asset_schema_registered");

        // Verify schema was stored
        let schema = ASSET_SCHEMAS.load(&deps.storage, ("test_game", "weapon")).unwrap();
        assert_eq!(schema.game_id, "test_game");
        assert_eq!(schema.asset_type, "weapon");
        assert_eq!(schema.schema.traits.len(), 2);
    }

    #[test]
    fn test_register_asset_schema_as_game_contract() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_game_msg).unwrap();

        // Register asset schema as game contract
        let info = mock_info("game_contract", &[]);
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: mock_asset_schema(),
        };

        let res = execute(deps.as_mut(), env, info, msg).unwrap();
        assert_eq!(res.events.len(), 1);
    }

    #[test]
    fn test_register_asset_schema_unauthorized() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_game_msg).unwrap();

        // Try to register asset schema as unauthorized user
        let info = mock_info("unauthorized", &[]);
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: mock_asset_schema(),
        };

        let err = execute(deps.as_mut(), env, info, msg).unwrap_err();
        assert!(matches!(err, ContractError::Chimera(ChimeraError::Unauthorized)));
    }

    #[test]
    fn test_register_asset_schema_game_not_found() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate contract
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        // Try to register asset schema for non-existent game
        let info = mock_info("admin", &[]);
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "nonexistent_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: mock_asset_schema(),
        };

        let err = execute(deps.as_mut(), env, info, msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::GameNotFound { .. })
        ));
    }

    #[test]
    fn test_update_game_status() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info.clone(), register_game_msg).unwrap();

        // Update game status
        let msg = ExecuteMsg::UpdateGameStatus {
            game_id: "test_game".to_string(),
            active: false,
        };

        let res = execute(deps.as_mut(), env, admin_info, msg).unwrap();
        assert_eq!(res.attributes.len(), 3);

        // Verify game status was updated
        let game = GAMES.load(&deps.storage, "test_game").unwrap();
        assert!(!game.active);
    }

    #[test]
    fn test_query_is_game_whitelisted() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_game_msg).unwrap();

        // Query whitelisted contract
        let msg = QueryMsg::IsGameWhitelisted {
            contract_address: "game_contract".to_string(),
        };
        let res = query(deps.as_ref(), env.clone(), msg).unwrap();
        let response: chimera_shared_types::IsGameWhitelistedResponse = from_json(&res).unwrap();
        assert!(response.is_whitelisted);
        assert_eq!(response.game_id, Some("test_game".to_string()));

        // Query non-whitelisted contract
        let msg = QueryMsg::IsGameWhitelisted {
            contract_address: "not_whitelisted".to_string(),
        };
        let res = query(deps.as_ref(), env, msg).unwrap();
        let response: chimera_shared_types::IsGameWhitelistedResponse = from_json(&res).unwrap();
        assert!(!response.is_whitelisted);
        assert_eq!(response.game_id, None);
    }

    #[test]
    fn test_query_get_game() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate and register game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_game_msg).unwrap();

        // Query existing game
        let msg = QueryMsg::GetGame {
            game_id: "test_game".to_string(),
        };
        let res = query(deps.as_ref(), env.clone(), msg).unwrap();
        let response: chimera_shared_types::GameInfoResponse = from_json(&res).unwrap();
        assert!(response.game.is_some());
        let game = response.game.unwrap();
        assert_eq!(game.game_id, "test_game");
        assert_eq!(game.metadata.name, "Test Game");

        // Query non-existent game
        let msg = QueryMsg::GetGame {
            game_id: "nonexistent".to_string(),
        };
        let res = query(deps.as_ref(), env, msg).unwrap();
        let response: chimera_shared_types::GameInfoResponse = from_json(&res).unwrap();
        assert!(response.game.is_none());
    }

    #[test]
    fn test_query_get_asset_schema() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Setup game and schema
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info.clone(), register_game_msg).unwrap();

        let register_schema_msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: mock_asset_schema(),
        };
        execute(deps.as_mut(), env.clone(), admin_info, register_schema_msg).unwrap();

        // Query existing schema
        let msg = QueryMsg::GetAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
        };
        let res = query(deps.as_ref(), env.clone(), msg).unwrap();
        let response: chimera_shared_types::AssetSchemaResponse = from_json(&res).unwrap();
        assert!(response.schema.is_some());
        let schema = response.schema.unwrap();
        assert_eq!(schema.game_id, "test_game");
        assert_eq!(schema.asset_type, "weapon");

        // Query non-existent schema
        let msg = QueryMsg::GetAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "nonexistent".to_string(),
        };
        let res = query(deps.as_ref(), env, msg).unwrap();
        let response: chimera_shared_types::AssetSchemaResponse = from_json(&res).unwrap();
        assert!(response.schema.is_none());
    }

    #[test]
    fn test_query_list_games() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate contract
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);

        // Register multiple games
        for i in 1..=3 {
            let register_game_msg = ExecuteMsg::RegisterGame {
                game_id: format!("test_game_{}", i),
                contract_address: format!("game_contract_{}", i),
                metadata: mock_game_metadata(),
            };
            execute(deps.as_mut(), env.clone(), admin_info.clone(), register_game_msg).unwrap();
        }

        // Deactivate one game
        let update_msg = ExecuteMsg::UpdateGameStatus {
            game_id: "test_game_2".to_string(),
            active: false,
        };
        execute(deps.as_mut(), env.clone(), admin_info, update_msg).unwrap();

        // Query all games
        let msg = QueryMsg::ListGames {
            pagination: None,
            active_only: None,
        };
        let res = query(deps.as_ref(), env.clone(), msg).unwrap();
        let response: chimera_shared_types::GamesListResponse = from_json(&res).unwrap();
        assert_eq!(response.games.len(), 3);
        assert_eq!(response.total, 3);

        // Query only active games
        let msg = QueryMsg::ListGames {
            pagination: None,
            active_only: Some(true),
        };
        let res = query(deps.as_ref(), env, msg).unwrap();
        let response: chimera_shared_types::GamesListResponse = from_json(&res).unwrap();
        assert_eq!(response.games.len(), 2); // Only active games
    }

    #[test]
    fn test_validation_invalid_game_id() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Instantiate contract
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);

        // Test empty game ID
        let msg = ExecuteMsg::RegisterGame {
            game_id: "".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        let err = execute(deps.as_mut(), env.clone(), admin_info.clone(), msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::InvalidGameId { .. })
        ));

        // Test game ID too long
        let msg = ExecuteMsg::RegisterGame {
            game_id: "a".repeat(65),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        let err = execute(deps.as_mut(), env.clone(), admin_info.clone(), msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::InvalidGameId { .. })
        ));

        // Test invalid characters
        let msg = ExecuteMsg::RegisterGame {
            game_id: "test@game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        let err = execute(deps.as_mut(), env, admin_info, msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::InvalidGameId { .. })
        ));
    }

    #[test]
    fn test_validation_invalid_asset_schema() {
        let mut deps = mock_dependencies();
        let env = mock_env();
        
        // Setup game
        let instantiate_info = mock_info("creator", &[]);
        let instantiate_msg = mock_instantiate_msg();
        instantiate(deps.as_mut(), env.clone(), instantiate_info, instantiate_msg).unwrap();

        let admin_info = mock_info("admin", &[]);
        let register_game_msg = ExecuteMsg::RegisterGame {
            game_id: "test_game".to_string(),
            contract_address: "game_contract".to_string(),
            metadata: mock_game_metadata(),
        };
        execute(deps.as_mut(), env.clone(), admin_info.clone(), register_game_msg).unwrap();

        // Test schema with no traits
        let mut invalid_schema = mock_asset_schema();
        invalid_schema.traits.clear();
        
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: invalid_schema,
        };
        let err = execute(deps.as_mut(), env.clone(), admin_info.clone(), msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::InvalidAssetSchema { .. })
        ));

        // Test schema with enum trait but no possible values
        let mut invalid_schema = mock_asset_schema();
        invalid_schema.traits[1].possible_values = None;
        
        let msg = ExecuteMsg::RegisterAssetSchema {
            game_id: "test_game".to_string(),
            asset_type: "weapon".to_string(),
            schema: invalid_schema,
        };
        let err = execute(deps.as_mut(), env, admin_info, msg).unwrap_err();
        assert!(matches!(
            err,
            ContractError::Chimera(ChimeraError::InvalidTraitDefinition { .. })
        ));
    }
}