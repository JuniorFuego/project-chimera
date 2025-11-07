pub use chimera_shared_types::error::{ChimeraError, ChimeraIdError, ChimeraResult};

// Re-export for backward compatibility
pub type ContractError = ChimeraIdError;