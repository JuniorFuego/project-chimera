'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';

// Rule template types
interface CScriptRule {
  id: string;
  name: string;
  description: string;
  conditions: any[];
  actions: any[];
  connections: any[];
  enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

interface RuleTemplatesModalProps {
  onSelectTemplate: (template: CScriptRule) => void;
  onClose: () => void;
}

// Pre-defined rule templates for common use cases
const RULE_TEMPLATES: Partial<CScriptRule>[] = [
  {
    id: 'level_milestone_template',
    name: 'Level Milestone Achievement',
    description: 'Grant an achievement when player reaches a specific level across any game',
    conditions: [
      {
        id: 'level_condition_001',
        type: 'player_stat',
        operator: 'greater_than',
        field: 'level',
        value: 25,
        position: { x: 100, y: 100 }
      }
    ],
    actions: [
      {
        id: 'mint_action_001',
        type: 'mint_achievement',
        parameters: { achievementId: 'level_25_master' },
        position: { x: 400, y: 100 }
      }
    ],
    connections: [
      {
        id: 'conn_001',
        from: 'level_condition_001',
        to: 'mint_action_001',
        type: 'and'
      }
    ],
    enabled: true
  },
  {
    id: 'cross_game_achievement_template',
    name: 'Cross-Game Achievement Unlock',
    description: 'Unlock special access when player has achievements in multiple games',
    conditions: [
      {
        id: 'achievement_condition_001',
        type: 'achievement',
        operator: 'exists',
        field: 'boss_defeat_dragon',
        value: true,
        position: { x: 50, y: 80 }
      },
      {
        id: 'achievement_condition_002',
        type: 'achievement',
        operator: 'exists',
        field: 'master_crafter',
        value: true,
        position: { x: 50, y: 200 }
      }
    ],
    actions: [
      {
        id: 'grant_access_001',
        type: 'grant_access',
        parameters: { accessType: 'elite_tournament' },
        position: { x: 400, y: 140 }
      }
    ],
    connections: [
      {
        id: 'conn_001',
        from: 'achievement_condition_001',
        to: 'grant_access_001',
        type: 'and'
      },
      {
        id: 'conn_002',
        from: 'achievement_condition_002',
        to: 'grant_access_001',
        type: 'and'
      }
    ],
    enabled: true
  },
  {
    id: 'asset_ownership_template',
    name: 'Asset-Based Rewards',
    description: 'Grant bonuses based on owning specific NFT assets',
    conditions: [
      {
        id: 'asset_condition_001',
        type: 'asset_owned',
        operator: 'exists',
        field: 'legendary',
        value: true,
        position: { x: 100, y: 100 }
      }
    ],
    actions: [
      {
        id: 'update_stat_001',
        type: 'update_stat',
        parameters: { statName: 'bonus_multiplier', value: 1.5 },
        position: { x: 400, y: 100 }
      }
    ],
    connections: [
      {
        id: 'conn_001',
        from: 'asset_condition_001',
        to: 'update_stat_001',
        type: 'and'
      }
    ],
    enabled: true
  },
  {
    id: 'time_based_template',
    name: 'Daily Login Rewards',
    description: 'Reward players for consistent daily activity',
    conditions: [
      {
        id: 'time_condition_001',
        type: 'time_based',
        operator: 'less_than',
        field: 'last_activity',
        value: 86400000, // 24 hours in milliseconds
        position: { x: 100, y: 100 }
      }
    ],
    actions: [
      {
        id: 'update_stat_001',
        type: 'update_stat',
        parameters: { statName: 'daily_streak', value: 1 },
        position: { x: 400, y: 100 }
      }
    ],
    connections: [
      {
        id: 'conn_001',
        from: 'time_condition_001',
        to: 'update_stat_001',
        type: 'and'
      }
    ],
    enabled: true
  }
];

/**
 * Rule Templates Modal Component
 * Displays pre-defined rule templates for common use cases
 */
export function RuleTemplatesModal({ onSelectTemplate, onClose }: RuleTemplatesModalProps) {
  const createCompleteRule = (template: Partial<CScriptRule>): CScriptRule => {
    return {
      id: `rule_${Date.now()}`,
      name: template.name || '',
      description: template.description || '',
      conditions: template.conditions || [],
      actions: template.actions || [],
      connections: template.connections || [],
      enabled: template.enabled || true,
      created_at: new Date(),
      updated_at: new Date()
    };
  };

  return (
    <Stack direction="vertical" spacing="lg" className="max-h-[80vh] overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold">Rule Templates</h2>
          <p className="text-gray-400 text-sm">Choose a template to get started quickly</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      {/* Templates Grid */}
      <Grid cols={{ xs: 1, md: 2 }} gap="lg">
        {RULE_TEMPLATES.map((template, index) => (
          <motion.div
            key={template.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card 
              variant="cosmic" 
              size="md" 
              glowing
              className="cursor-pointer hover:border-blue-400/50 transition-all duration-200"
              onClick={() => onSelectTemplate(createCompleteRule(template))}
            >
              <Stack direction="vertical" spacing="md">
                <div>
                  <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                  <p className="text-sm text-gray-400 mt-1">{template.description}</p>
                </div>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{template.conditions?.length || 0} condition(s)</span>
                  <span>{template.actions?.length || 0} action(s)</span>
                </div>
                
                <div className="pt-2 border-t border-gray-600/30">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      {template.conditions?.map((_, i) => (
                        <div key={i} className="w-2 h-2 bg-purple-400 rounded-full" />
                      ))}
                    </div>
                    <span className="text-gray-400">→</span>
                    <div className="flex space-x-1">
                      {template.actions?.map((_, i) => (
                        <div key={i} className="w-2 h-2 bg-green-400 rounded-full" />
                      ))}
                    </div>
                  </div>
                </div>
              </Stack>
            </Card>
          </motion.div>
        ))}
      </Grid>

      {/* Custom Template Option */}
      <Card variant="outlined" className="border-dashed border-gray-500/50">
        <div className="text-center py-8">
          <div className="text-4xl mb-4 text-gray-400">+</div>
          <h3 className="text-lg font-semibold text-gray-300 mb-2">Start from Scratch</h3>
          <p className="text-sm text-gray-500 mb-4">Create a completely custom rule</p>
          <Button 
            variant="ghost" 
            onClick={() => {
              onSelectTemplate({
                id: `rule_${Date.now()}`,
                name: '',
                description: '',
                conditions: [],
                actions: [],
                connections: [],
                enabled: true,
                created_at: new Date(),
                updated_at: new Date()
              });
            }}
          >
            Start Blank Rule
          </Button>
        </div>
      </Card>
    </Stack>
  );
}