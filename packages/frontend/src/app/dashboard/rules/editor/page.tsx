'use client';

import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input, Select, Textarea } from '@/components/ui/Form';
import { RuleTestSimulator } from '@/components/rules/RuleTestSimulator';
import { RuleTemplatesModal } from '@/components/rules/RuleTemplatesModal';

// Rule Engine Types
interface RuleCondition {
  id: string;
  type: 'player_stat' | 'achievement' | 'game_event' | 'time_based' | 'asset_owned';
  operator: 'equals' | 'greater_than' | 'less_than' | 'contains' | 'exists';
  field: string;
  value: string | number | boolean;
  position: { x: number; y: number };
}

interface RuleAction {
  id: string;
  type: 'mint_achievement' | 'grant_access' | 'update_stat' | 'trigger_event';
  parameters: Record<string, any>;
  position: { x: number; y: number };
}

interface RuleConnection {
  id: string;
  from: string;
  to: string;
  type: 'and' | 'or';
}

interface CScriptRule {
  id: string;
  name: string;
  description: string;
  conditions: RuleCondition[];
  actions: RuleAction[];
  connections: RuleConnection[];
  enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

// Block types for drag and drop
const CONDITION_BLOCKS = [
  { type: 'player_stat', label: 'Player Statistic', icon: '📊', color: 'blue' },
  { type: 'achievement', label: 'Achievement Check', icon: '🏆', color: 'yellow' },
  { type: 'game_event', label: 'Game Event', icon: '🎮', color: 'purple' },
  { type: 'time_based', label: 'Time Condition', icon: '⏰', color: 'green' },
  { type: 'asset_owned', label: 'Asset Ownership', icon: '💎', color: 'pink' },
];

const ACTION_BLOCKS = [
  { type: 'mint_achievement', label: 'Mint Achievement', icon: '✨', color: 'gold' },
  { type: 'grant_access', label: 'Grant Access', icon: '🔑', color: 'cyan' },
  { type: 'update_stat', label: 'Update Statistic', icon: '📈', color: 'orange' },
  { type: 'trigger_event', label: 'Trigger Event', icon: '⚡', color: 'red' },
];

const OPERATORS = [
  { value: 'equals', label: 'Equals (=)' },
  { value: 'greater_than', label: 'Greater Than (>)' },
  { value: 'less_than', label: 'Less Than (<)' },
  { value: 'contains', label: 'Contains' },
  { value: 'exists', label: 'Exists' },
];

/**
 * C-Script Visual Rule Editor
 * Drag-and-drop interface for creating cross-game rules
 */
export default function RuleEditorPage() {
  const [rule, setRule] = useState<CScriptRule>({
    id: '',
    name: '',
    description: '',
    conditions: [],
    actions: [],
    connections: [],
    enabled: true,
    created_at: new Date(),
    updated_at: new Date(),
  });

  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [draggedBlock, setDraggedBlock] = useState<any>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionFrom, setConnectionFrom] = useState<string | null>(null);
  const [showProperties, setShowProperties] = useState(false);
  const [showTestSimulator, setShowTestSimulator] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  // Handle drag start from palette
  const handleDragStart = (blockType: any, e: React.DragEvent) => {
    setDraggedBlock(blockType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  // Handle drop on canvas
  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedBlock || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - canvasOffset.x) / zoom;
    const y = (e.clientY - rect.top - canvasOffset.y) / zoom;

    const newId = `${draggedBlock.type}_${Date.now()}`;
    
    if (CONDITION_BLOCKS.find(b => b.type === draggedBlock.type)) {
      const newCondition: RuleCondition = {
        id: newId,
        type: draggedBlock.type,
        operator: 'equals',
        field: '',
        value: '',
        position: { x, y },
      };
      setRule(prev => ({
        ...prev,
        conditions: [...prev.conditions, newCondition]
      }));
    } else if (ACTION_BLOCKS.find(b => b.type === draggedBlock.type)) {
      const newAction: RuleAction = {
        id: newId,
        type: draggedBlock.type,
        parameters: {},
        position: { x, y },
      };
      setRule(prev => ({
        ...prev,
        actions: [...prev.actions, newAction]
      }));
    }

    setDraggedBlock(null);
  };

  // Handle block selection
  const handleBlockClick = (blockId: string) => {
    setSelectedBlock(blockId);
    setShowProperties(true);
  };

  // Handle connection creation
  const handleConnectionStart = (blockId: string) => {
    if (isConnecting && connectionFrom === blockId) {
      setIsConnecting(false);
      setConnectionFrom(null);
    } else if (isConnecting && connectionFrom && connectionFrom !== blockId) {
      // Create connection
      const newConnection: RuleConnection = {
        id: `conn_${Date.now()}`,
        from: connectionFrom,
        to: blockId,
        type: 'and',
      };
      setRule(prev => ({
        ...prev,
        connections: [...prev.connections, newConnection]
      }));
      setIsConnecting(false);
      setConnectionFrom(null);
    } else {
      setIsConnecting(true);
      setConnectionFrom(blockId);
    }
  };

  // Validate rule
  const validateRule = (): string[] => {
    const errors: string[] = [];
    
    if (!rule.name.trim()) errors.push('Rule name is required');
    if (rule.conditions.length === 0) errors.push('At least one condition is required');
    if (rule.actions.length === 0) errors.push('At least one action is required');
    
    // Check for incomplete conditions
    rule.conditions.forEach(condition => {
      if (!condition.field.trim()) errors.push(`Condition ${condition.id} missing field`);
      if (condition.value === '') errors.push(`Condition ${condition.id} missing value`);
    });

    return errors;
  };

  // Save rule
  const handleSave = async () => {
    const errors = validateRule();
    setValidationErrors(errors);
    
    if (errors.length === 0) {
      try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        alert('Rule saved successfully!');
      } catch (error) {
        alert('Failed to save rule');
      }
    }
  };

  // Test rule
  const handleTest = () => {
    const errors = validateRule();
    setValidationErrors(errors);
    if (errors.length === 0) {
      setShowProperties(false);
      setShowTestSimulator(true);
    }
  };

  return (
    <Container size="full" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="lg">
        {/* Header */}
        <motion.div
          className="flex justify-between items-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
              C-Script Rule Editor
            </h1>
            <p className="text-lg text-gray-400 mt-2">
              Create cross-game rules with visual drag-and-drop interface
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleTest} disabled={rule.conditions.length === 0}>
              Test Rule
            </Button>
            <Button variant="ghost" onClick={() => setShowTemplates(true)}>
              Templates
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Save Rule
            </Button>
          </div>
        </motion.div>

        {/* Rule Basic Info */}
        <Card variant="cosmic" size="lg" glowing>
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold">Rule Configuration</h2>
            
            <Grid cols={{ xs: 1, md: 2 }} gap="lg">
              <Input
                id="rule-name"
                label="Rule Name"
                value={rule.name}
                onChange={(e) => setRule(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Cross-Game Achievement Unlock"
                required
              />
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="rule-enabled"
                  checked={rule.enabled}
                  onChange={(e) => setRule(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="rounded border-gray-600 text-blue-500 focus:ring-blue-500"
                />
                <label htmlFor="rule-enabled" className="text-sm font-medium text-gray-300">
                  Rule Enabled
                </label>
              </div>
            </Grid>
            
            <Textarea
              id="rule-description"
              label="Description"
              value={rule.description}
              onChange={(e) => setRule(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe what this rule does and when it triggers..."
              rows={3}
            />
          </Stack>
        </Card>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <Card variant="outlined" className="border-red-600/30 bg-red-900/20">
            <Stack direction="vertical" spacing="sm">
              <h3 className="text-lg font-semibold text-red-400">Validation Errors</h3>
              <ul className="space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index} className="text-red-300 text-sm flex items-center">
                    <span className="text-red-400 mr-2">•</span>
                    {error}
                  </li>
                ))}
              </ul>
            </Stack>
          </Card>
        )}

        {/* Test Simulator Modal */}
        <AnimatePresence>
          {showTestSimulator && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
              onClick={() => setShowTestSimulator(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-gray-900 rounded-lg border border-gray-600/30 max-w-4xl w-full max-h-[90vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <RuleTestSimulator 
                    rule={rule}
                    onClose={() => setShowTestSimulator(false)}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rule Templates Modal */}
        <AnimatePresence>
          {showTemplates && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
              onClick={() => setShowTemplates(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-gray-900 rounded-lg border border-gray-600/30 max-w-4xl w-full max-h-[90vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <RuleTemplatesModal 
                    onSelectTemplate={(template) => {
                      setRule(template);
                      setShowTemplates(false);
                    }}
                    onClose={() => setShowTemplates(false)}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </Stack>
    </Container>
  );
}