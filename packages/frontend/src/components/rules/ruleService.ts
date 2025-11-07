'use client';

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

// API endpoints
const API_BASE_URL = '/api/rules';

/**
 * Saves a rule to the backend
 * @param rule The rule to save
 * @returns The saved rule with server-generated fields
 */
export async function saveRule(rule: CScriptRule): Promise<CScriptRule> {
  try {
    const response = await fetch(`${API_BASE_URL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(rule),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to save rule');
    }

    return await response.json();
  } catch (error) {
    console.error('Error saving rule:', error);
    throw error;
  }
}

/**
 * Loads a rule from the backend by ID
 * @param ruleId The ID of the rule to load
 * @returns The loaded rule
 */
export async function loadRule(ruleId: string): Promise<CScriptRule> {
  try {
    const response = await fetch(`${API_BASE_URL}/${ruleId}`);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to load rule');
    }

    return await response.json();
  } catch (error) {
    console.error('Error loading rule:', error);
    throw error;
  }
}

/**
 * Updates an existing rule
 * @param rule The rule to update
 * @returns The updated rule
 */
export async function updateRule(rule: CScriptRule): Promise<CScriptRule> {
  try {
    const response = await fetch(`${API_BASE_URL}/${rule.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(rule),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to update rule');
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating rule:', error);
    throw error;
  }
}

/**
 * Deletes a rule by ID
 * @param ruleId The ID of the rule to delete
 */
export async function deleteRule(ruleId: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/${ruleId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to delete rule');
    }
  } catch (error) {
    console.error('Error deleting rule:', error);
    throw error;
  }
}

/**
 * Lists all rules
 * @returns An array of rules
 */
export async function listRules(): Promise<CScriptRule[]> {
  try {
    const response = await fetch(`${API_BASE_URL}`);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to list rules');
    }

    return await response.json();
  } catch (error) {
    console.error('Error listing rules:', error);
    throw error;
  }
}