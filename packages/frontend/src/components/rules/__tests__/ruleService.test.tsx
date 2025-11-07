'use client';

import { 
  saveRule, 
  updateRule, 
  loadRule, 
  deleteRule, 
  listRules 
} from '@/components/rules/ruleService';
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

// Mock fetch
const mockFetch = (handler) => {
  global.fetch = jest.fn(handler);
};

// Create a sample rule for testing
const createSampleRule = (overrides = {}): CScriptRule => {
  return {
    id: 'test-rule-id',
    gameId: 'test-game',
    name: 'Test Rule',
    description: 'A test rule',
    enabled: true,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    conditions: [{
      id: 'test-condition-id',
      conditionType: 'achievement',
      target: 'level',
      operator: 'greater_than',
      value: '25',
      position: { x: 100, y: 100 }
    }],
    actions: [{
      id: 'test-action-id',
      type: 'mint_achievement',
      parameters: { achievementId: 'test_achievement' },
      position: { x: 400, y: 100 }
    }],
    connections: [{
      id: 'test-connection-id',
      from: 'test-condition-id',
      to: 'test-action-id',
      type: 'and'
    }],
    ...overrides
  };
};

describe('Rule Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('saves a new rule', async () => {
    const sampleRule = createSampleRule({ id: undefined });
    const savedRule = createSampleRule();
    
    mockFetch(() => {
      return {
        ok: true,
        json: async () => savedRule
      };
    });
    
    const result = await saveRule(sampleRule);
    expect(result).toEqual(savedRule);
    expect(fetch).toHaveBeenCalledWith('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleRule)
    });
  });

  test('updates an existing rule', async () => {
    const sampleRule = createSampleRule();
    const updatedRule = {
      ...sampleRule,
      name: 'Updated Rule Name'
    };
    
    mockFetch(() => {
      return {
        ok: true,
        json: async () => updatedRule
      };
    });
    
    const result = await updateRule(sampleRule);
    expect(result).toEqual(updatedRule);
    expect(fetch).toHaveBeenCalledWith(`/api/rules/${sampleRule.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleRule)
    });
  });

  test('loads a rule by ID', async () => {
    const sampleRule = createSampleRule();
    
    mockFetch(() => {
      return {
        ok: true,
        json: async () => sampleRule
      };
    });
    
    const result = await loadRule(sampleRule.id);
    expect(result).toEqual(sampleRule);
    expect(fetch).toHaveBeenCalledWith(`/api/rules/${sampleRule.id}`);
  });

  test('deletes a rule by ID', async () => {
    const sampleRule = createSampleRule();
    
    mockFetch(() => {
      return {
        ok: true
      };
    });
    
    await expect(deleteRule(sampleRule.id)).resolves.not.toThrow();
    expect(fetch).toHaveBeenCalledWith(`/api/rules/${sampleRule.id}`, {
      method: 'DELETE'
    });
  });

  test('lists all rules', async () => {
    const sampleRules = [
      createSampleRule({ id: 'rule1' }),
      createSampleRule({ id: 'rule2' })
    ];
    
    mockFetch(() => {
      return {
        ok: true,
        json: async () => sampleRules
      };
    });
    
    const result = await listRules();
    expect(result).toEqual(sampleRules);
    expect(fetch).toHaveBeenCalledWith('/api/rules');
  });

  test('handles error when saving rule', async () => {
    const sampleRule = createSampleRule({ id: undefined });
    
    mockFetch(() => {
      return {
        ok: false,
        json: async () => ({ message: 'Save failed' })
      };
    });
    
    await expect(saveRule(sampleRule)).rejects.toThrow('Save failed');
  });
});