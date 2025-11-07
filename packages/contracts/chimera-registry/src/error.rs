pub use chimera_shared_types::error::{ChimeraError, ChimeraRegistryError, ChimeraResult};

// Re-export for backward compatibility
pub type ContractError = ChimeraRegistryError;