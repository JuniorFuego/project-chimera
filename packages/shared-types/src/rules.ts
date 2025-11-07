/**
 * C-Script Rules Engine Types
 */

export interface Rule {
  id: string;
  gameId: string;               // Game that owns this rule
  name: string;
  description: string;
  conditions: Condition[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Condition {
  conditionType: ConditionType;
  target: string;               // What to check
  operator: Operator;           // How to compare
  value: string;                // Expected value
  sourceGame?: string;          // Specific game (optional)
  logicalOperator?: LogicalOperator; // AND/OR with next condition
}

export enum ConditionType {
  Achievement = "achievement",
  AssetTrait = "asset_trait",
  StampCount = "stamp_count",
  GameHistory = "game_history",
}

export enum Operator {
  Equals = "equals",
  GreaterThan = "greater_than",
  LessThan = "less_than",
  Contains = "contains",
  HasAny = "has_any",
}

export enum LogicalOperator {
  And = "and",
  Or = "or",
}

export interface RuleData {
  rule_id: string;
  game_id: string;
  name: string;
  description: string;
  conditions: Condition[];
}

export interface RuleEvaluationResult {
  result: boolean;
  details?: string;
}