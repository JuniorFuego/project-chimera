/**
 * Smart Contract Interface Types
 */

export interface ChimeraConfig {
  rpcEndpoint: string;
  graphqlEndpoint: string;
  contracts: {
    chimeraId: string;
    chimeraRegistry: string;
    cScriptEngine: string;
  };
}

// Contract Message Types
export interface ExecuteMsg {
  [key: string]: any;
}

export interface QueryMsg {
  [key: string]: any;
}

// Common contract responses
export interface ContractResponse<T = any> {
  data: T;
  events?: ContractEvent[];
}

export interface ContractEvent {
  type: string;
  attributes: Array<{
    key: string;
    value: string;
  }>;
}