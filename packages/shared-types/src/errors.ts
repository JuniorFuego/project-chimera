/**
 * Error Types and Codes
 */

export class ChimeraError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ChimeraError';
  }
}

export enum ErrorCodes {
  NETWORK_ERROR = 'NETWORK_ERROR',
  CONTRACT_ERROR = 'CONTRACT_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  NOT_FOUND = 'NOT_FOUND',
  GAME_NOT_REGISTERED = 'GAME_NOT_REGISTERED',
  INVALID_STAMP_DATA = 'INVALID_STAMP_DATA',
  RULE_EVALUATION_FAILED = 'RULE_EVALUATION_FAILED',
  ASSET_SCHEMA_NOT_FOUND = 'ASSET_SCHEMA_NOT_FOUND',
}