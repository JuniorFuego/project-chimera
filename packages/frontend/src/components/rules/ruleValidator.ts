'use client';

import { Rule, Condition } from '@/shared-types/src/rules';

// Extended types for the visual editor
interface RuleCondition extends Condition {
  id: string;
  position: { x: number; y: number };
}

interface RuleAction {
  id: string;
  type: 'grant_access' | 'mint_achievement' | 'update_stat' | 'custom';
  parameters: Record<string, any>;
  position: { x: number; y: number };
}

interface RuleConnection {
  id: string;
  from: string;
  to: string;
  type: 'and' | 'or' | 'not';
}

interface CScriptRule extends Rule {
  conditions: RuleCondition[];
  actions: RuleAction[];
  connections: RuleConnection[];
  enabled: boolean;
}

/**
 * Validates a CScript rule to ensure it meets all requirements
 * @param rule The rule to validate
 * @returns An object containing validation results
 */
export function validateRule(rule: CScriptRule) {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Check rule name
  if (!rule.name || rule.name.trim().length === 0) {
    errors.push('Rule name is required');
  } else if (rule.name.length > 100) {
    warnings.push('Rule name is quite long (should be under 100 characters)');
  }
  
  // Check rule description
  if (!rule.description || rule.description.trim().length === 0) {
    warnings.push('Rule description is recommended');
  }
  
  // Check conditions
  if (rule.conditions.length === 0) {
    errors.push('At least one condition is required');
    warnings.push('No conditions defined');
  } else {
    rule.conditions.forEach((condition, index) => {
      if (!condition.conditionType) {
        errors.push(`Condition ${index + 1} is missing a type`);
      }
      if (!condition.target) {
        errors.push(`Condition ${index + 1} is missing a target`);
      }
      if (!condition.operator) {
        errors.push(`Condition ${index + 1} is missing an operator`);
      }
      if (condition.value === undefined || condition.value === null) {
        errors.push(`Condition ${index + 1} is missing a value`);
      }
    });
  }
  
  // Check actions
  if (rule.actions.length === 0) {
    errors.push('At least one action is required');
    warnings.push('No actions defined');
  } else {
    rule.actions.forEach((action, index) => {
      if (!action.type) {
        errors.push(`Action ${index + 1} is missing a type`);
      }
      if (!action.parameters || Object.keys(action.parameters).length === 0) {
        errors.push(`Action ${index + 1} is missing parameters`);
      }
    });
  }
  
  // Check connections
  if (rule.connections.length === 0 && rule.conditions.length > 0 && rule.actions.length > 0) {
    warnings.push('No connections defined between conditions and actions');
  } else {
    rule.connections.forEach((connection, index) => {
      if (!connection.from) {
        errors.push(`Connection ${index + 1} is missing a source`);
      }
      if (!connection.to) {
        errors.push(`Connection ${index + 1} is missing a target`);
      }
      if (!connection.type) {
        errors.push(`Connection ${index + 1} is missing a type`);
      }
    });
  }
  
  // Additional validation based on rule type
  // This is where you would add specific validation for different rule types
  // For example, time-based rules might have specific requirements
  
  return {
    isValid: errors.length === 0,
    hasWarnings: warnings.length > 0,
    errors,
    warnings
  };
}