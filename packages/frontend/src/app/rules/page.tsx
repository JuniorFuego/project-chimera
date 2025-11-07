'use client';

import React, { useState, useEffect } from 'react';
import { Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { RuleBuilder } from '@/components/rules/RuleBuilder';
import { CScriptRule } from '@/shared-types/src/rules';
import { listRules, deleteRule } from '@/components/rules/ruleService';
import { RuleTemplatesModal } from '@/components/rules/RuleTemplatesModal';

export default function RulesPage() {
  const [rules, setRules] = useState<CScriptRule[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingRule, setEditingRule] = useState<CScriptRule | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load rules from API
  useEffect(() => {
    async function fetchRules() {
      try {
        setLoading(true);
        const fetchedRules = await listRules();
        setRules(fetchedRules);
        setError(null);
      } catch (err) {
        console.error('Error fetching rules:', err);
        setError('Failed to load rules. Please try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchRules();
  }, []);

  // Handle create new rule
  const handleCreateRule = () => {
    setEditingRule({
      id: `rule_${Date.now()}`,
      name: 'New Rule',
      description: 'A new rule for player conditions and actions',
      conditions: [],
      actions: [],
      connections: [],
      enabled: true
    });
    setShowBuilder(true);
  };

  // Handle edit rule
  const handleEditRule = (rule: CScriptRule) => {
    setEditingRule({ ...rule });
    setShowBuilder(true);
  };

  // Handle save rule
  const handleSaveRule = (savedRule: CScriptRule) => {
    // Update local state with the saved rule
    setRules(prevRules => {
      const existingIndex = prevRules.findIndex(r => r.id === savedRule.id);
      if (existingIndex >= 0) {
        // Update existing rule
        return prevRules.map(r => r.id === savedRule.id ? savedRule : r);
      } else {
        // Add new rule
        return [savedRule, ...prevRules];
      }
    });
    
    // Close the builder
    setShowBuilder(false);
    setEditingRule(null);
  };

  // Handle delete rule
  const handleDeleteRule = async (ruleId: string) => {
    if (window.confirm('Are you sure you want to delete this rule?')) {
      try {
        await deleteRule(ruleId);
        // Remove the rule from local state
        setRules(prevRules => prevRules.filter(r => r.id !== ruleId));
      } catch (err) {
        console.error('Error deleting rule:', err);
        alert('Failed to delete rule. Please try again.');
      }
    }
  };

  // Handle apply template
  const handleApplyTemplate = (template: CScriptRule) => {
    setEditingRule(template);
    setShowBuilder(true);
    setShowTemplates(false);
  };

  return (
    <Stack direction="vertical" spacing="lg">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Rule Management</h1>
        <div className="space-x-2">
          <Button onClick={() => setShowTemplates(true)}>
            Use Template
          </Button>
          <Button onClick={handleCreateRule}>
            Create New Rule
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-6 text-center">
          <p>Loading rules...</p>
        </Card>
      ) : error ? (
        <Card className="p-6 bg-red-900/20 border-red-800">
          <p className="text-red-400">{error}</p>
        </Card>
      ) : (
        <Grid cols={3} spacing="lg">
          {rules.map(rule => (
            <Card key={rule.id} className="p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">{rule.name}</h3>
                  <p className="text-gray-400 text-sm mt-1">{rule.description}</p>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditRule(rule)}
                  >
                    Edit
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    color="danger"
                    onClick={() => handleDeleteRule(rule.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-800">
                <div className="flex justify-between text-sm">
                  <span>Conditions: {rule.conditions.length}</span>
                  <span>Actions: {rule.actions.length}</span>
                </div>
              </div>
            </Card>
          ))}
          {rules.length === 0 && (
            <Card className="p-6 text-center col-span-3">
              <p className="text-gray-400">No rules found. Create a new rule to get started.</p>
            </Card>
          )}
        </Grid>
      )}

      {/* Rule Builder Modal */}
      {showBuilder && editingRule && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold">{editingRule.id ? 'Edit Rule' : 'Create New Rule'}</h2>
              <Button 
                variant="ghost" 
                onClick={() => {
                  setShowBuilder(false);
                  setEditingRule(null);
                }}
              >
                ✕
              </Button>
            </div>
            <div className="p-4">
              <RuleBuilder 
                rule={editingRule}
                onSave={handleSaveRule}
                onCancel={() => {
                  setShowBuilder(false);
                  setEditingRule(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Rule Templates Modal */}
      {showTemplates && (
        <RuleTemplatesModal 
          onSelectTemplate={handleApplyTemplate}
          onClose={() => setShowTemplates(false)}
        />
      )}
    </Stack>
  );
}