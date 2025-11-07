'use client';

import { validateRule } from '@/components/rules/ruleValidator';
import { Rule } from '@/shared-types/src/rules';

// Extended types for the visual editor
interface RuleCondition {
  id: string;
  conditionType: string;
  target: string;
  operator: string;
  value: string;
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

describe('Rule Validator', () => {
  test('validates complete rule correctly', () => {
    const rule: CScriptRule = {
      id: 'rule_123',
      gameId: 'test-game',
      name: 'Test Rule',
      description: 'A test rule',
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      conditions: [
        {
          id: 'cond_1',
          conditionType: 'achievement',
          target: 'level',
          operator: 'greater_than',
          value: '25',
          position: { x: 100, y: 100 }
        }
      ],
      actions: [
        {
          id: 'act_1',
          type: 'mint_achievement',
          parameters: { achievementId: 'test_achievement' },
          position: { x: 400, y: 100 }
        }
      ],
      connections: [
        {
          id: 'conn_1',
          from: 'cond_1',
          to: 'act_1',
          type: 'and'
        }
      ]
    };
    
    const result = validateRule(rule);
    expect(result.isValid).toBe(true);
    expect(result.hasWarnings).toBe(false);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  test('catches missing rule_name', () => {
    const rule: CScriptRule = {
      id: 'rule_123',
      gameId: 'test-game',
      name: '',
      description: '', // Empty description to trigger warning
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      conditions: [
        {
          id: 'cond_1',
          conditionType: 'achievement',
          target: 'level',
          operator: 'greater_than',
          value: '25',
          position: { x: 100, y: 100 }
        }
      ],
      actions: [
        {
          id: 'act_1',
          type: 'mint_achievement',
          parameters: { achievementId: 'test_achievement' },
          position: { x: 400, y: 100 }
        }
      ],
      connections: [
        {
          id: 'conn_1',
          from: 'cond_1',
          to: 'act_1',
          type: 'and'
        }
      ]
    };
    
    const result = validateRule(rule);
    expect(result.isValid).toBe(false);
    expect(result.hasWarnings).toBe(true);
    expect(result.errors).toContain('Rule name is required');
    expect(result.warnings).toContain('Rule description is recommended');
  });

  test('catches missing_conditions', () => {
    const rule: CScriptRule = {
      id: 'rule_123',
      gameId: 'test-game',
      name: 'Test Rule',
      description: 'A test rule',
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      conditions: [],
      actions: [
        {
          id: 'act_1',
          type: 'mint_achievement',
          parameters: { achievementId: 'test_achievement' },
          position: { x: 400, y: 100 }
        }
      ],
      connections: []
    };
    
    const result = validateRule(rule);
    expect(result.isValid).toBe(false);
    expect(result.hasWarnings).toBe(true);
    expect(result.errors).toContain('At least one condition is required');
  });

  test('catches_missing_actions', () => {
    const rule: CScriptRule = {
      id: 'rule_123',
      gameId: 'test-game',
      name: 'Test Rule',
      description: 'A test rule',
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      conditions: [
        {
          id: 'cond_1',
          conditionType: 'achievement',
          target: 'level',
          operator: 'greater_than',
          value: '25',
          position: { x: 100, y: 100 }
        }
      ],
      actions: [],
      connections: []
    };
    
    const result = validateRule(rule);
    expect(result.isValid).toBe(false);
    expect(result.hasWarnings).toBe(true);
    expect(result.errors).toContain('At least one action is required');
  });

  test('detects warnings_for_long_name', () => {
    const rule: CScriptRule = {
      id: 'rule_123',
      gameId: 'test-game',
      name: 'This is a very long rule name that exceeds the recommended 100 characters limit. This is a very long rule name that exceeds the recommended 100 characters limit.',
      description: 'A test rule',
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      conditions: [
        {
          id: 'cond_1',
          conditionType: 'achievement',
          target: 'level',
          operator: 'greater_than',
          value: '25',
          position: { x: 100, y: 100 }
        }
      ],
      actions: [
        {
          id: 'act_1',
          type: 'mint_achievement',
          parameters: { achievementId: 'test_achievement' },
          position: { x: 400, y: 100 }
        }
      ],
      connections: []
    };
    
    const result = validateRule(rule);
    expect(result.isValid).toBe(true);
    expect(result.hasWarnings).toBe(true);
    expect(result.warnings).toContain('Rule name is quite long (should be under 100 characters)');
  });
});