use cosmwasm_std::{Addr, Api, StdResult, Timestamp};
use crate::error::{ChimeraError, ChimeraResult};
use crate::types::{
    AssetSchema, Condition, ConditionType, GameMetadata, Operator, StampData, TraitDefinition,
    TraitType,
};

/// Validation utilities
pub mod validation {
    use super::*;

    /// Validates a game ID format
    pub fn validate_game_id(game_id: &str) -> ChimeraResult<()> {
        if game_id.is_empty() {
            return Err(ChimeraError::InvalidGameId {
                reason: "Game ID cannot be empty".to_string(),
            });
        }

        if game_id.len() > 64 {
            return Err(ChimeraError::InvalidGameId {
                reason: "Game ID cannot exceed 64 characters".to_string(),
            });
        }

        // Check for valid characters (alphanumeric, hyphens, underscores)
        if !game_id
            .chars()
            .all(|c| c.is_alphanumeric() || c == '-' || c == '_')
        {
            return Err(ChimeraError::InvalidGameId {
                reason: "Game ID can only contain alphanumeric characters, hyphens, and underscores"
                    .to_string(),
            });
        }

        Ok(())
    }

    /// Validates a rule ID format
    pub fn validate_rule_id(rule_id: &str) -> ChimeraResult<()> {
        if rule_id.is_empty() {
            return Err(ChimeraError::InvalidRule {
                reason: "Rule ID cannot be empty".to_string(),
            });
        }

        if rule_id.len() > 128 {
            return Err(ChimeraError::InvalidRule {
                reason: "Rule ID cannot exceed 128 characters".to_string(),
            });
        }

        Ok(())
    }

    /// Validates stamp data
    pub fn validate_stamp_data(stamp: &StampData) -> ChimeraResult<()> {
        validate_game_id(&stamp.game_id)?;

        if stamp.achievement_type.is_empty() {
            return Err(ChimeraError::InvalidStampData {
                reason: "Achievement type cannot be empty".to_string(),
            });
        }

        if stamp.achievement_type.len() > 128 {
            return Err(ChimeraError::InvalidStampData {
                reason: "Achievement type cannot exceed 128 characters".to_string(),
            });
        }

        if stamp.value.is_empty() {
            return Err(ChimeraError::InvalidStampData {
                reason: "Value cannot be empty".to_string(),
            });
        }

        if stamp.value.len() > 256 {
            return Err(ChimeraError::InvalidStampData {
                reason: "Value cannot exceed 256 characters".to_string(),
            });
        }

        if let Some(metadata) = &stamp.metadata {
            if metadata.len() > 1024 {
                return Err(ChimeraError::InvalidStampData {
                    reason: "Metadata cannot exceed 1024 characters".to_string(),
                });
            }
        }

        // Validate timestamp is not in the future (with 5 minute tolerance)
        let current_time = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();
        
        if stamp.timestamp > current_time + 300 {
            return Err(ChimeraError::InvalidTimestamp {
                timestamp: stamp.timestamp,
            });
        }

        Ok(())
    }

    /// Validates game metadata
    pub fn validate_game_metadata(metadata: &GameMetadata) -> ChimeraResult<()> {
        if metadata.name.is_empty() {
            return Err(ChimeraError::InvalidValue {
                field: "name".to_string(),
                reason: "Game name cannot be empty".to_string(),
            });
        }

        if metadata.name.len() > 128 {
            return Err(ChimeraError::InvalidStringLength {
                field: "name".to_string(),
                min: 1,
                max: 128,
            });
        }

        if metadata.description.len() > 1024 {
            return Err(ChimeraError::InvalidStringLength {
                field: "description".to_string(),
                min: 0,
                max: 1024,
            });
        }

        if metadata.version.is_empty() {
            return Err(ChimeraError::InvalidValue {
                field: "version".to_string(),
                reason: "Version cannot be empty".to_string(),
            });
        }

        // Validate URL format if provided
        if let Some(website) = &metadata.website {
            if !website.starts_with("http://") && !website.starts_with("https://") {
                return Err(ChimeraError::InvalidValue {
                    field: "website".to_string(),
                    reason: "Website must be a valid HTTP/HTTPS URL".to_string(),
                });
            }
        }

        if let Some(logo_url) = &metadata.logo_url {
            if !logo_url.starts_with("http://") && !logo_url.starts_with("https://") {
                return Err(ChimeraError::InvalidValue {
                    field: "logo_url".to_string(),
                    reason: "Logo URL must be a valid HTTP/HTTPS URL".to_string(),
                });
            }
        }

        Ok(())
    }

    /// Validates asset schema
    pub fn validate_asset_schema(schema: &AssetSchema) -> ChimeraResult<()> {
        if schema.traits.is_empty() {
            return Err(ChimeraError::InvalidAssetSchema {
                reason: "Asset schema must have at least one trait".to_string(),
            });
        }

        if schema.traits.len() > 50 {
            return Err(ChimeraError::InvalidAssetSchema {
                reason: "Asset schema cannot have more than 50 traits".to_string(),
            });
        }

        for trait_def in &schema.traits {
            validate_trait_definition(trait_def)?;
        }

        if schema.rarity_levels.is_empty() {
            return Err(ChimeraError::InvalidAssetSchema {
                reason: "Asset schema must define at least one rarity level".to_string(),
            });
        }

        if schema.categories.is_empty() {
            return Err(ChimeraError::InvalidAssetSchema {
                reason: "Asset schema must define at least one category".to_string(),
            });
        }

        Ok(())
    }

    /// Validates trait definition
    pub fn validate_trait_definition(trait_def: &TraitDefinition) -> ChimeraResult<()> {
        if trait_def.name.is_empty() {
            return Err(ChimeraError::InvalidTraitDefinition {
                trait_name: trait_def.name.clone(),
                reason: "Trait name cannot be empty".to_string(),
            });
        }

        if trait_def.name.len() > 64 {
            return Err(ChimeraError::InvalidTraitDefinition {
                trait_name: trait_def.name.clone(),
                reason: "Trait name cannot exceed 64 characters".to_string(),
            });
        }

        if trait_def.description.len() > 256 {
            return Err(ChimeraError::InvalidTraitDefinition {
                trait_name: trait_def.name.clone(),
                reason: "Trait description cannot exceed 256 characters".to_string(),
            });
        }

        // Validate enum values if trait type is Enum
        if matches!(trait_def.trait_type, TraitType::Enum) {
            if trait_def.possible_values.is_none() {
                return Err(ChimeraError::InvalidTraitDefinition {
                    trait_name: trait_def.name.clone(),
                    reason: "Enum traits must define possible values".to_string(),
                });
            }

            if let Some(values) = &trait_def.possible_values {
                if values.is_empty() {
                    return Err(ChimeraError::InvalidTraitDefinition {
                        trait_name: trait_def.name.clone(),
                        reason: "Enum traits must have at least one possible value".to_string(),
                    });
                }

                if values.len() > 100 {
                    return Err(ChimeraError::InvalidTraitDefinition {
                        trait_name: trait_def.name.clone(),
                        reason: "Enum traits cannot have more than 100 possible values"
                            .to_string(),
                    });
                }
            }
        }

        Ok(())
    }

    /// Validates condition
    pub fn validate_condition(condition: &Condition) -> ChimeraResult<()> {
        if condition.target.is_empty() {
            return Err(ChimeraError::InvalidCondition {
                reason: "Condition target cannot be empty".to_string(),
            });
        }

        if condition.target.len() > 128 {
            return Err(ChimeraError::InvalidCondition {
                reason: "Condition target cannot exceed 128 characters".to_string(),
            });
        }

        if condition.value.is_empty() {
            return Err(ChimeraError::InvalidCondition {
                reason: "Condition value cannot be empty".to_string(),
            });
        }

        if condition.value.len() > 256 {
            return Err(ChimeraError::InvalidCondition {
                reason: "Condition value cannot exceed 256 characters".to_string(),
            });
        }

        // Validate source game if provided
        if let Some(source_game) = &condition.source_game {
            validate_game_id(source_game)?;
        }

        // Validate operator compatibility with condition type
        match condition.condition_type {
            ConditionType::StampCount => {
                if !matches!(
                    condition.operator,
                    Operator::Equals
                        | Operator::GreaterThan
                        | Operator::LessThan
                        | Operator::GreaterThanOrEqual
                        | Operator::LessThanOrEqual
                ) {
                    return Err(ChimeraError::InvalidCondition {
                        reason: "StampCount conditions only support numeric operators".to_string(),
                    });
                }
            }
            ConditionType::Achievement => {
                // All operators are valid for achievements
            }
            ConditionType::AssetTrait => {
                // All operators are valid for asset traits
            }
            ConditionType::GameHistory => {
                if !matches!(condition.operator, Operator::Contains | Operator::HasAny) {
                    return Err(ChimeraError::InvalidCondition {
                        reason: "GameHistory conditions only support Contains and HasAny operators"
                            .to_string(),
                    });
                }
            }
        }

        Ok(())
    }

    /// Validates address format
    pub fn validate_address(api: &dyn Api, addr: &str) -> ChimeraResult<Addr> {
        api.addr_validate(addr).map_err(|_| ChimeraError::InvalidAddress {
            address: addr.to_string(),
        })
    }

    /// Validates pagination parameters
    pub fn validate_pagination(start_after: &Option<String>, limit: &Option<u32>) -> ChimeraResult<()> {
        if let Some(limit_val) = limit {
            if *limit_val == 0 {
                return Err(ChimeraError::InvalidPagination {
                    reason: "Limit cannot be zero".to_string(),
                });
            }
            if *limit_val > 100 {
                return Err(ChimeraError::PaginationLimitExceeded { max: 100 });
            }
        }

        Ok(())
    }
}

/// Data transformation utilities
pub mod transform {
    use super::*;

    /// Converts timestamp to Timestamp
    pub fn u64_to_timestamp(timestamp: u64) -> Timestamp {
        Timestamp::from_seconds(timestamp)
    }

    /// Converts Timestamp to u64
    pub fn timestamp_to_u64(timestamp: Timestamp) -> u64 {
        timestamp.seconds()
    }

    /// Normalizes string for consistent storage
    pub fn normalize_string(input: &str) -> String {
        input.trim().to_lowercase()
    }

    /// Sanitizes metadata string
    pub fn sanitize_metadata(metadata: &str) -> String {
        // Remove control characters and normalize whitespace
        metadata
            .chars()
            .filter(|c| !c.is_control() || c.is_whitespace())
            .collect::<String>()
            .split_whitespace()
            .collect::<Vec<&str>>()
            .join(" ")
    }

    /// Generates a unique stamp key for deduplication
    pub fn generate_stamp_key(stamp: &StampData) -> String {
        format!("{}:{}:{}", stamp.game_id, stamp.achievement_type, stamp.value)
    }

    /// Generates a unique asset schema key
    pub fn generate_asset_schema_key(game_id: &str, asset_type: &str) -> String {
        format!("{}:{}", game_id, asset_type)
    }
}

/// Serialization utilities
pub mod serialization {
    use super::*;
    use cosmwasm_std::{from_binary, to_binary, Binary};
    use serde::{Deserialize, Serialize};

    /// Safely serialize data to binary
    pub fn safe_serialize<T: Serialize>(data: &T) -> ChimeraResult<Binary> {
        to_binary(data).map_err(|e| ChimeraError::SerializationFailed {
            reason: e.to_string(),
        })
    }

    /// Safely deserialize data from binary
    pub fn safe_deserialize<T: for<'de> Deserialize<'de>>(data: &Binary) -> ChimeraResult<T> {
        from_binary(data).map_err(|e| ChimeraError::DeserializationFailed {
            reason: e.to_string(),
        })
    }
}

/// Constants for validation limits
pub mod constants {
    pub const MAX_GAME_ID_LENGTH: usize = 64;
    pub const MAX_RULE_ID_LENGTH: usize = 128;
    pub const MAX_ACHIEVEMENT_TYPE_LENGTH: usize = 128;
    pub const MAX_STAMP_VALUE_LENGTH: usize = 256;
    pub const MAX_STAMP_METADATA_LENGTH: usize = 1024;
    pub const MAX_GAME_NAME_LENGTH: usize = 128;
    pub const MAX_GAME_DESCRIPTION_LENGTH: usize = 1024;
    pub const MAX_TRAIT_NAME_LENGTH: usize = 64;
    pub const MAX_TRAIT_DESCRIPTION_LENGTH: usize = 256;
    pub const MAX_CONDITION_TARGET_LENGTH: usize = 128;
    pub const MAX_CONDITION_VALUE_LENGTH: usize = 256;
    pub const MAX_TRAITS_PER_SCHEMA: usize = 50;
    pub const MAX_ENUM_VALUES: usize = 100;
    pub const MAX_CONDITIONS_PER_RULE: u32 = 20;
    pub const MAX_PAGINATION_LIMIT: u32 = 100;
    pub const TIMESTAMP_TOLERANCE_SECONDS: u64 = 300; // 5 minutes
}