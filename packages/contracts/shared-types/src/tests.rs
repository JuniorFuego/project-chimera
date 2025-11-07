#[cfg(test)]
mod tests {
    use super::*;
    use cosmwasm_std::testing::mock_dependencies;
    use cosmwasm_std::{from_binary, to_binary, Addr, Timestamp};
    use crate::error::ChimeraError;
    use crate::types::*;
    use crate::utils::{serialization, transform, validation};

    // Test data structures serialization/deserialization
    mod serialization_tests {
        use super::*;

        #[test]
        fn test_stamp_data_serialization() {
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level_reached".to_string(),
                value: "10".to_string(),
                metadata: Some("extra info".to_string()),
                timestamp: 1234567890,
            };

            let binary = to_binary(&stamp).unwrap();
            let deserialized: StampData = from_binary(&binary).unwrap();

            assert_eq!(stamp.game_id, deserialized.game_id);
            assert_eq!(stamp.achievement_type, deserialized.achievement_type);
            assert_eq!(stamp.value, deserialized.value);
            assert_eq!(stamp.metadata, deserialized.metadata);
            assert_eq!(stamp.timestamp, deserialized.timestamp);
        }

        #[test]
        fn test_passport_info_serialization() {
            let passport = PassportInfo {
                player: Addr::unchecked("cosmos1player"),
                passport_id: "passport_123".to_string(),
                stamps: vec![StampData {
                    game_id: "game1".to_string(),
                    achievement_type: "level".to_string(),
                    value: "5".to_string(),
                    metadata: None,
                    timestamp: 1234567890,
                }],
                created_at: Timestamp::from_seconds(1234567890),
                updated_at: Timestamp::from_seconds(1234567900),
            };

            let binary = to_binary(&passport).unwrap();
            let deserialized: PassportInfo = from_binary(&binary).unwrap();

            assert_eq!(passport.player, deserialized.player);
            assert_eq!(passport.passport_id, deserialized.passport_id);
            assert_eq!(passport.stamps.len(), deserialized.stamps.len());
            assert_eq!(passport.created_at, deserialized.created_at);
            assert_eq!(passport.updated_at, deserialized.updated_at);
        }

        #[test]
        fn test_game_metadata_serialization() {
            let metadata = GameMetadata {
                name: "Test Game".to_string(),
                description: "A test game for validation".to_string(),
                version: "1.0.0".to_string(),
                website: Some("https://testgame.com".to_string()),
                logo_url: Some("https://testgame.com/logo.png".to_string()),
            };

            let binary = to_binary(&metadata).unwrap();
            let deserialized: GameMetadata = from_binary(&binary).unwrap();

            assert_eq!(metadata.name, deserialized.name);
            assert_eq!(metadata.description, deserialized.description);
            assert_eq!(metadata.version, deserialized.version);
            assert_eq!(metadata.website, deserialized.website);
            assert_eq!(metadata.logo_url, deserialized.logo_url);
        }

        #[test]
        fn test_asset_schema_serialization() {
            let schema = AssetSchema {
                traits: vec![TraitDefinition {
                    name: "rarity".to_string(),
                    trait_type: TraitType::Enum,
                    possible_values: Some(vec!["common".to_string(), "rare".to_string()]),
                    description: "Item rarity".to_string(),
                    universal: true,
                }],
                rarity_levels: vec!["common".to_string(), "rare".to_string()],
                categories: vec!["weapon".to_string(), "armor".to_string()],
                version: 1,
            };

            let binary = to_binary(&schema).unwrap();
            let deserialized: AssetSchema = from_binary(&binary).unwrap();

            assert_eq!(schema.traits.len(), deserialized.traits.len());
            assert_eq!(schema.rarity_levels, deserialized.rarity_levels);
            assert_eq!(schema.categories, deserialized.categories);
            assert_eq!(schema.version, deserialized.version);
        }

        #[test]
        fn test_rule_serialization() {
            let rule = Rule {
                rule_id: "test_rule".to_string(),
                game_id: "test_game".to_string(),
                name: "Level Check".to_string(),
                description: "Check if player reached level 10".to_string(),
                conditions: vec![Condition {
                    condition_type: ConditionType::Achievement,
                    target: "level_reached".to_string(),
                    operator: Operator::GreaterThanOrEqual,
                    value: "10".to_string(),
                    source_game: Some("source_game".to_string()),
                    logical_operator: None,
                }],
                active: true,
                created_at: Timestamp::from_seconds(1234567890),
                updated_at: Timestamp::from_seconds(1234567900),
            };

            let binary = to_binary(&rule).unwrap();
            let deserialized: Rule = from_binary(&binary).unwrap();

            assert_eq!(rule.rule_id, deserialized.rule_id);
            assert_eq!(rule.game_id, deserialized.game_id);
            assert_eq!(rule.name, deserialized.name);
            assert_eq!(rule.description, deserialized.description);
            assert_eq!(rule.conditions.len(), deserialized.conditions.len());
            assert_eq!(rule.active, deserialized.active);
        }

        #[test]
        fn test_condition_serialization() {
            let condition = Condition {
                condition_type: ConditionType::StampCount,
                target: "boss_defeated".to_string(),
                operator: Operator::GreaterThan,
                value: "5".to_string(),
                source_game: None,
                logical_operator: Some(LogicalOperator::And),
            };

            let binary = to_binary(&condition).unwrap();
            let deserialized: Condition = from_binary(&binary).unwrap();

            assert_eq!(condition.condition_type, deserialized.condition_type);
            assert_eq!(condition.target, deserialized.target);
            assert_eq!(condition.operator, deserialized.operator);
            assert_eq!(condition.value, deserialized.value);
            assert_eq!(condition.source_game, deserialized.source_game);
            assert_eq!(condition.logical_operator, deserialized.logical_operator);
        }

        #[test]
        fn test_rule_evaluation_result_serialization() {
            let result = RuleEvaluationResult {
                rule_id: "test_rule".to_string(),
                player: Addr::unchecked("cosmos1player"),
                result: true,
                evaluated_at: Timestamp::from_seconds(1234567890),
                condition_results: vec![ConditionResult {
                    condition_index: 0,
                    result: true,
                    actual_value: Some("15".to_string()),
                    error: None,
                }],
            };

            let binary = to_binary(&result).unwrap();
            let deserialized: RuleEvaluationResult = from_binary(&binary).unwrap();

            assert_eq!(result.rule_id, deserialized.rule_id);
            assert_eq!(result.player, deserialized.player);
            assert_eq!(result.result, deserialized.result);
            assert_eq!(result.evaluated_at, deserialized.evaluated_at);
            assert_eq!(result.condition_results.len(), deserialized.condition_results.len());
        }
    }

    // Test validation functions
    mod validation_tests {
        use super::*;

        #[test]
        fn test_validate_game_id_success() {
            assert!(validation::validate_game_id("valid_game_id").is_ok());
            assert!(validation::validate_game_id("game-123").is_ok());
            assert!(validation::validate_game_id("GAME_ID").is_ok());
        }

        #[test]
        fn test_validate_game_id_failure() {
            // Empty game ID
            assert!(matches!(
                validation::validate_game_id(""),
                Err(ChimeraError::InvalidGameId { .. })
            ));

            // Too long
            let long_id = "a".repeat(65);
            assert!(matches!(
                validation::validate_game_id(&long_id),
                Err(ChimeraError::InvalidGameId { .. })
            ));

            // Invalid characters
            assert!(matches!(
                validation::validate_game_id("game@id"),
                Err(ChimeraError::InvalidGameId { .. })
            ));
        }

        #[test]
        fn test_validate_stamp_data_success() {
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level_reached".to_string(),
                value: "10".to_string(),
                metadata: Some("extra info".to_string()),
                timestamp: 1234567890,
            };

            assert!(validation::validate_stamp_data(&stamp).is_ok());
        }

        #[test]
        fn test_validate_stamp_data_failure() {
            // Empty achievement type
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "".to_string(),
                value: "10".to_string(),
                metadata: None,
                timestamp: 1234567890,
            };
            assert!(matches!(
                validation::validate_stamp_data(&stamp),
                Err(ChimeraError::InvalidStampData { .. })
            ));

            // Empty value
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level".to_string(),
                value: "".to_string(),
                metadata: None,
                timestamp: 1234567890,
            };
            assert!(matches!(
                validation::validate_stamp_data(&stamp),
                Err(ChimeraError::InvalidStampData { .. })
            ));

            // Metadata too long
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level".to_string(),
                value: "10".to_string(),
                metadata: Some("a".repeat(1025)),
                timestamp: 1234567890,
            };
            assert!(matches!(
                validation::validate_stamp_data(&stamp),
                Err(ChimeraError::InvalidStampData { .. })
            ));
        }

        #[test]
        fn test_validate_game_metadata_success() {
            let metadata = GameMetadata {
                name: "Test Game".to_string(),
                description: "A test game".to_string(),
                version: "1.0.0".to_string(),
                website: Some("https://testgame.com".to_string()),
                logo_url: Some("https://testgame.com/logo.png".to_string()),
            };

            assert!(validation::validate_game_metadata(&metadata).is_ok());
        }

        #[test]
        fn test_validate_game_metadata_failure() {
            // Empty name
            let metadata = GameMetadata {
                name: "".to_string(),
                description: "A test game".to_string(),
                version: "1.0.0".to_string(),
                website: None,
                logo_url: None,
            };
            assert!(matches!(
                validation::validate_game_metadata(&metadata),
                Err(ChimeraError::InvalidValue { .. })
            ));

            // Invalid website URL
            let metadata = GameMetadata {
                name: "Test Game".to_string(),
                description: "A test game".to_string(),
                version: "1.0.0".to_string(),
                website: Some("invalid-url".to_string()),
                logo_url: None,
            };
            assert!(matches!(
                validation::validate_game_metadata(&metadata),
                Err(ChimeraError::InvalidValue { .. })
            ));
        }

        #[test]
        fn test_validate_asset_schema_success() {
            let schema = AssetSchema {
                traits: vec![TraitDefinition {
                    name: "rarity".to_string(),
                    trait_type: TraitType::Enum,
                    possible_values: Some(vec!["common".to_string(), "rare".to_string()]),
                    description: "Item rarity".to_string(),
                    universal: true,
                }],
                rarity_levels: vec!["common".to_string(), "rare".to_string()],
                categories: vec!["weapon".to_string()],
                version: 1,
            };

            assert!(validation::validate_asset_schema(&schema).is_ok());
        }

        #[test]
        fn test_validate_asset_schema_failure() {
            // Empty traits
            let schema = AssetSchema {
                traits: vec![],
                rarity_levels: vec!["common".to_string()],
                categories: vec!["weapon".to_string()],
                version: 1,
            };
            assert!(matches!(
                validation::validate_asset_schema(&schema),
                Err(ChimeraError::InvalidAssetSchema { .. })
            ));

            // Empty rarity levels
            let schema = AssetSchema {
                traits: vec![TraitDefinition {
                    name: "test".to_string(),
                    trait_type: TraitType::String,
                    possible_values: None,
                    description: "test".to_string(),
                    universal: false,
                }],
                rarity_levels: vec![],
                categories: vec!["weapon".to_string()],
                version: 1,
            };
            assert!(matches!(
                validation::validate_asset_schema(&schema),
                Err(ChimeraError::InvalidAssetSchema { .. })
            ));
        }

        #[test]
        fn test_validate_condition_success() {
            let condition = Condition {
                condition_type: ConditionType::Achievement,
                target: "level_reached".to_string(),
                operator: Operator::GreaterThan,
                value: "10".to_string(),
                source_game: Some("test_game".to_string()),
                logical_operator: None,
            };

            assert!(validation::validate_condition(&condition).is_ok());
        }

        #[test]
        fn test_validate_condition_failure() {
            // Empty target
            let condition = Condition {
                condition_type: ConditionType::Achievement,
                target: "".to_string(),
                operator: Operator::Equals,
                value: "10".to_string(),
                source_game: None,
                logical_operator: None,
            };
            assert!(matches!(
                validation::validate_condition(&condition),
                Err(ChimeraError::InvalidCondition { .. })
            ));

            // Invalid operator for StampCount
            let condition = Condition {
                condition_type: ConditionType::StampCount,
                target: "boss_defeated".to_string(),
                operator: Operator::Contains,
                value: "5".to_string(),
                source_game: None,
                logical_operator: None,
            };
            assert!(matches!(
                validation::validate_condition(&condition),
                Err(ChimeraError::InvalidCondition { .. })
            ));
        }

        #[test]
        fn test_validate_address() {
            let deps = mock_dependencies();
            
            // Valid address
            assert!(validation::validate_address(&deps.api, "cosmos1player").is_ok());
            
            // Invalid address
            assert!(matches!(
                validation::validate_address(&deps.api, "invalid"),
                Err(ChimeraError::InvalidAddress { .. })
            ));
        }

        #[test]
        fn test_validate_pagination() {
            // Valid pagination
            assert!(validation::validate_pagination(&None, &Some(50)).is_ok());
            assert!(validation::validate_pagination(&Some("start".to_string()), &Some(10)).is_ok());

            // Invalid pagination - zero limit
            assert!(matches!(
                validation::validate_pagination(&None, &Some(0)),
                Err(ChimeraError::InvalidPagination { .. })
            ));

            // Invalid pagination - limit too high
            assert!(matches!(
                validation::validate_pagination(&None, &Some(101)),
                Err(ChimeraError::PaginationLimitExceeded { .. })
            ));
        }
    }

    // Test transformation functions
    mod transform_tests {
        use super::*;

        #[test]
        fn test_timestamp_conversion() {
            let timestamp_u64 = 1234567890u64;
            let timestamp = transform::u64_to_timestamp(timestamp_u64);
            let converted_back = transform::timestamp_to_u64(timestamp);

            assert_eq!(timestamp_u64, converted_back);
        }

        #[test]
        fn test_normalize_string() {
            assert_eq!(transform::normalize_string("  Test String  "), "test string");
            assert_eq!(transform::normalize_string("UPPERCASE"), "uppercase");
            assert_eq!(transform::normalize_string("MiXeD cAsE"), "mixed case");
        }

        #[test]
        fn test_sanitize_metadata() {
            let input = "Test\nmetadata\twith\rcontrol\x00chars";
            let sanitized = transform::sanitize_metadata(input);
            assert_eq!(sanitized, "Test metadata with control chars");

            let input_with_spaces = "  Multiple   spaces   between   words  ";
            let sanitized = transform::sanitize_metadata(input_with_spaces);
            assert_eq!(sanitized, "Multiple spaces between words");
        }

        #[test]
        fn test_generate_stamp_key() {
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level_reached".to_string(),
                value: "10".to_string(),
                metadata: None,
                timestamp: 1234567890,
            };

            let key = transform::generate_stamp_key(&stamp);
            assert_eq!(key, "test_game:level_reached:10");
        }

        #[test]
        fn test_generate_asset_schema_key() {
            let key = transform::generate_asset_schema_key("test_game", "weapon");
            assert_eq!(key, "test_game:weapon");
        }
    }

    // Test serialization utilities
    mod serialization_util_tests {
        use super::*;

        #[test]
        fn test_safe_serialize_deserialize() {
            let stamp = StampData {
                game_id: "test_game".to_string(),
                achievement_type: "level_reached".to_string(),
                value: "10".to_string(),
                metadata: Some("extra info".to_string()),
                timestamp: 1234567890,
            };

            let binary = serialization::safe_serialize(&stamp).unwrap();
            let deserialized: StampData = serialization::safe_deserialize(&binary).unwrap();

            assert_eq!(stamp.game_id, deserialized.game_id);
            assert_eq!(stamp.achievement_type, deserialized.achievement_type);
            assert_eq!(stamp.value, deserialized.value);
            assert_eq!(stamp.metadata, deserialized.metadata);
            assert_eq!(stamp.timestamp, deserialized.timestamp);
        }
    }

    // Test error types
    mod error_tests {
        use super::*;

        #[test]
        fn test_chimera_error_display() {
            let error = ChimeraError::GameNotFound {
                game_id: "test_game".to_string(),
            };
            assert_eq!(error.to_string(), "Game not found: test_game");

            let error = ChimeraError::InvalidStampData {
                reason: "Invalid format".to_string(),
            };
            assert_eq!(error.to_string(), "Invalid stamp data: Invalid format");
        }

        #[test]
        fn test_error_conversion() {
            let std_error = cosmwasm_std::StdError::generic_err("test error");
            let chimera_error: ChimeraError = std_error.into();
            
            match chimera_error {
                ChimeraError::Std(_) => (),
                _ => panic!("Expected Std error variant"),
            }
        }
    }
}