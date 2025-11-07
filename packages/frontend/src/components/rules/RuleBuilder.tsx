'use client';

import React, { useState, useCallback } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Stack } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input, Select } from '@/components/ui/Form';
import { Rule, Condition } from '@/shared-types/src/rules';

// Extended types for the visual editor
interface RuleCondition extends Condition {
  id: string;
  position: { x: number; y: number };
  sourceGame?: string;
  logicalOperator?: 'and' | 'or';
}

interface RuleAction {
  id: string;
  type: 'grant_access' | 'mint_achievement' | 'update_stat' | 'trigger_event' | 'custom';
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

interface RuleBuilderProps {
  rule?: CScriptRule;
  onSave?: (rule: CScriptRule) => void;
  onCancel?: () => void;
}

// Drag and drop item types
const ItemTypes = {
  CONDITION: 'condition',
  ACTION: 'action',
};

// Validation errors interface
interface ValidationError {
  id: string;
  type: 'condition' | 'action' | 'rule';
  field: string;
  message: string;
}

// Draggable Condition Component
interface DraggableConditionProps {
  condition: RuleCondition;
  onUpdate: (condition: RuleCondition) => void;
  onDelete: (id: string) => void;
  errors: ValidationError[];
}

function DraggableCondition({ condition, onUpdate, onDelete, errors }: DraggableConditionProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.CONDITION,
    item: { id: condition.id, type: 'condition' },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const conditionErrors = errors.filter(e => e.id === condition.id);
  const hasErrors = conditionErrors.length > 0;

  return (
    <div
      ref={drag}
      style={{
        left: condition.position.x,
        top: condition.position.y,
        opacity: isDragging ? 0.5 : 1,
      }}
      className={`absolute w-64 p-3 rounded-lg border cursor-move transition-all duration-200 ${
        hasErrors 
          ? 'border-red-500 bg-red-500/10' 
          : 'border-purple-500/50 bg-purple-500/10'
      } hover:border-purple-400`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-purple-300">Condition</span>
          <button
            onClick={() => onDelete(condition.id)}
            className="text-gray-400 hover:text-red-400 text-xs"
          >
            ✕
          </button>
        </div>
        
        <Select
          id={`condition-type-${condition.id}`}
          value={condition.conditionType}
          onChange={(e) => onUpdate({ ...condition, conditionType: e.target.value as any })}
          options={[
            { value: 'achievement', label: 'Achievement' },
            { value: 'asset_trait', label: 'Asset Trait' },
            { value: 'stamp_count', label: 'Stamp Count' },
            { value: 'game_history', label: 'Game History' },
          ]}
          className="w-full text-xs"
        />
        
        <Input
          value={condition.target}
          onChange={(e) => onUpdate({ ...condition, target: e.target.value })}
          placeholder="Target field"
          className="w-full text-xs"
        />
        
        <div className="flex space-x-1">
          <Select
            id={`condition-operator-${condition.id}`}
            value={condition.operator}
            onChange={(e) => onUpdate({ ...condition, operator: e.target.value as any })}
            options={[
              { value: 'equals', label: '=' },
              { value: 'greater_than', label: '>' },
              { value: 'less_than', label: '<' },
              { value: 'contains', label: '∋' },
              { value: 'has_any', label: '∃' },
            ]}
            className="flex-1 text-xs"
          />
          <Input
            value={condition.value}
            onChange={(e) => onUpdate({ ...condition, value: e.target.value })}
            placeholder="Value"
            className="flex-1 text-xs"
          />
        </div>
        
        {condition.conditionType === 'achievement' && (
          <Input
            value={condition.sourceGame || ''}
            onChange={(e) => onUpdate({ ...condition, sourceGame: e.target.value })}
            placeholder="Source game (optional)"
            className="w-full text-xs"
          />
        )}
        
        {conditionErrors.length > 0 && (
          <div className="text-xs text-red-400 space-y-1">
            {conditionErrors.map(error => (
              <div key={error.field}>• {error.message}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Draggable Action Component
interface DraggableActionProps {
  action: RuleAction;
  onUpdate: (action: RuleAction) => void;
  onDelete: (id: string) => void;
  errors: ValidationError[];
}

function DraggableAction({ action, onUpdate, onDelete, errors }: DraggableActionProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.ACTION,
    item: { id: action.id, type: 'action' },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const actionErrors = errors.filter(e => e.id === action.id);
  const hasErrors = actionErrors.length > 0;

  return (
    <div
      ref={drag}
      style={{
        left: action.position.x,
        top: action.position.y,
        opacity: isDragging ? 0.5 : 1,
      }}
      className={`absolute w-64 p-3 rounded-lg border cursor-move transition-all duration-200 ${
        hasErrors 
          ? 'border-red-500 bg-red-500/10' 
          : 'border-green-500/50 bg-green-500/10'
      } hover:border-green-400`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-green-300">Action</span>
          <button
            onClick={() => onDelete(action.id)}
            className="text-gray-400 hover:text-red-400 text-xs"
          >
            ✕
          </button>
        </div>
        
        <Select
          id={`action-type-${action.id}`}
          value={action.type}
          onChange={(e) => onUpdate({ ...action, type: e.target.value as any })}
          options={[
            { value: 'mint_achievement', label: 'Mint Achievement' },
            { value: 'grant_access', label: 'Grant Access' },
            { value: 'update_stat', label: 'Update Stat' },
            { value: 'trigger_event', label: 'Trigger Event' },
          ]}
          className="w-full text-xs"
        />
        
        {action.type === 'mint_achievement' && (
          <Input
            value={action.parameters.achievementId || ''}
            onChange={(e) => onUpdate({ 
              ...action, 
              parameters: { ...action.parameters, achievementId: e.target.value }
            })}
            placeholder="Achievement ID"
            className="w-full text-xs"
          />
        )}
        
        {action.type === 'grant_access' && (
          <Input
            value={action.parameters.accessType || ''}
            onChange={(e) => onUpdate({ 
              ...action, 
              parameters: { ...action.parameters, accessType: e.target.value }
            })}
            placeholder="Access type"
            className="w-full text-xs"
          />
        )}
        
        {action.type === 'update_stat' && (
          <div className="flex space-x-1">
            <Input
              value={action.parameters.statName || ''}
              onChange={(e) => onUpdate({ 
                ...action, 
                parameters: { ...action.parameters, statName: e.target.value }
              })}
              placeholder="Stat name"
              className="flex-1 text-xs"
            />
            <Input
              value={action.parameters.value || ''}
              onChange={(e) => onUpdate({ 
                ...action, 
                parameters: { ...action.parameters, value: Number(e.target.value) }
              })}
              placeholder="Value"
              type="number"
              className="flex-1 text-xs"
            />
          </div>
        )}
        
        {action.type === 'trigger_event' && (
          <Input
            value={action.parameters.eventType || ''}
            onChange={(e) => onUpdate({ 
              ...action, 
              parameters: { ...action.parameters, eventType: e.target.value }
            })}
            placeholder="Event type"
            className="w-full text-xs"
          />
        )}
        
        {actionErrors.length > 0 && (
          <div className="text-xs text-red-400 space-y-1">
            {actionErrors.map(error => (
              <div key={error.field}>• {error.message}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Enhanced Rule Builder Component with Drag & Drop
export function RuleBuilder({ rule: initialRule, onSave, onCancel }: RuleBuilderProps = {}) {
  const [rule, setRule] = useState<CScriptRule>(initialRule || {
    id: `rule_${Date.now()}`,
    gameId: '',
    name: '',
    description: '',
    conditions: [],
    actions: [],
    connections: [],
    enabled: true,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  // Validate rule and its components
  const validateRule = useCallback((ruleToValidate: CScriptRule): ValidationError[] => {
    const errors: ValidationError[] = [];
    
    // Rule-level validation
    if (!ruleToValidate.name.trim()) {
      errors.push({
        id: ruleToValidate.id,
        type: 'rule',
        field: 'name',
        message: 'Rule name is required'
      });
    }
    
    if (!ruleToValidate.description.trim()) {
      errors.push({
        id: ruleToValidate.id,
        type: 'rule',
        field: 'description',
        message: 'Rule description is required'
      });
    }
    
    if (ruleToValidate.conditions.length === 0) {
      errors.push({
        id: ruleToValidate.id,
        type: 'rule',
        field: 'conditions',
        message: 'At least one condition is required'
      });
    }
    
    if (ruleToValidate.actions.length === 0) {
      errors.push({
        id: ruleToValidate.id,
        type: 'rule',
        field: 'actions',
        message: 'At least one action is required'
      });
    }
    
    // Condition validation
    ruleToValidate.conditions.forEach(condition => {
      if (!condition.target || !String(condition.target).trim()) {
        errors.push({
          id: condition.id,
          type: 'condition',
          field: 'target',
          message: 'Target field is required'
        });
      }
      
      if (condition.value === undefined || condition.value === null || !String(condition.value).trim()) {
        errors.push({
          id: condition.id,
          type: 'condition',
          field: 'value',
          message: 'Value is required'
        });
      }
      
      // Validate numeric values for numeric operators
      if (['greater_than', 'less_than', 'greater_than_or_equal', 'less_than_or_equal'].includes(condition.operator)) {
        if (condition.value !== undefined && condition.value !== null && isNaN(Number(condition.value))) {
          errors.push({
            id: condition.id,
            type: 'condition',
            field: 'value',
            message: 'Numeric value required for this operator'
          });
        }
      }
    });
    
    // Action validation
    ruleToValidate.actions.forEach(action => {
      switch (action.type) {
        case 'mint_achievement':
          if (!action.parameters.achievementId?.trim()) {
            errors.push({
              id: action.id,
              type: 'action',
              field: 'achievementId',
              message: 'Achievement ID is required'
            });
          }
          break;
        case 'grant_access':
          if (!action.parameters.accessType?.trim()) {
            errors.push({
              id: action.id,
              type: 'action',
              field: 'accessType',
              message: 'Access type is required'
            });
          }
          break;
        case 'update_stat':
          if (!action.parameters.statName?.trim()) {
            errors.push({
              id: action.id,
              type: 'action',
              field: 'statName',
              message: 'Stat name is required'
            });
          }
          if (action.parameters.value === undefined || action.parameters.value === null) {
            errors.push({
              id: action.id,
              type: 'action',
              field: 'value',
              message: 'Stat value is required'
            });
          }
          break;
        case 'trigger_event':
          if (!action.parameters.eventType?.trim()) {
            errors.push({
              id: action.id,
              type: 'action',
              field: 'eventType',
              message: 'Event type is required'
            });
          }
          break;
      }
    });
    
    return errors;
  }, []);
  
  // Update validation when rule changes
  React.useEffect(() => {
    const errors = validateRule(rule);
    setValidationErrors(errors);
  }, [rule, validateRule]);

  // Canvas drop handler
  const [{ canDrop, isOver }, drop] = useDrop(() => ({
    accept: [ItemTypes.CONDITION, ItemTypes.ACTION],
    drop: (item: any, monitor) => {
      const delta = monitor.getDifferenceFromInitialOffset();
      if (delta) {
        moveItem(item.id, item.type, delta);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  }));

  // Move item on canvas
  const moveItem = (id: string, type: string, delta: { x: number; y: number }) => {
    setRule(prev => {
      if (type === 'condition') {
        return {
          ...prev,
          conditions: prev.conditions.map(condition => 
            condition.id === id 
              ? { 
                  ...condition, 
                  position: { 
                    x: Math.max(0, Math.min(canvasSize.width - 264, condition.position.x + delta.x)),
                    y: Math.max(0, Math.min(canvasSize.height - 200, condition.position.y + delta.y))
                  }
                }
              : condition
          )
        };
      } else {
        return {
          ...prev,
          actions: prev.actions.map(action => 
            action.id === id 
              ? { 
                  ...action, 
                  position: { 
                    x: Math.max(0, Math.min(canvasSize.width - 264, action.position.x + delta.x)),
                    y: Math.max(0, Math.min(canvasSize.height - 200, action.position.y + delta.y))
                  }
                }
              : action
          )
        };
      }
    });
  };

  // Add a new condition
  const addCondition = () => {
    const newCondition: RuleCondition = {
      id: `condition_${Date.now()}`,
      conditionType: 'achievement' as any,
      target: '',
      operator: 'equals' as any,
      value: '',
      position: { 
        x: Math.random() * (canvasSize.width - 264), 
        y: Math.random() * (canvasSize.height - 200) 
      }
    };
    
    setRule(prev => ({
      ...prev,
      conditions: [...prev.conditions, newCondition]
    }));
  };

  // Add a new action
  const addAction = () => {
    const newAction: RuleAction = {
      id: `action_${Date.now()}`,
      type: 'mint_achievement',
      parameters: {},
      position: { 
        x: Math.random() * (canvasSize.width - 264), 
        y: Math.random() * (canvasSize.height - 200) 
      }
    };
    
    setRule(prev => ({
      ...prev,
      actions: [...prev.actions, newAction]
    }));
  };

  // Update condition
  const updateCondition = (updatedCondition: RuleCondition) => {
    setRule(prev => ({
      ...prev,
      conditions: prev.conditions.map(c => 
        c.id === updatedCondition.id ? updatedCondition : c
      )
    }));
  };

  // Update action
  const updateAction = (updatedAction: RuleAction) => {
    setRule(prev => ({
      ...prev,
      actions: prev.actions.map(a => 
        a.id === updatedAction.id ? updatedAction : a
      )
    }));
  };

  // Delete condition
  const deleteCondition = (id: string) => {
    setRule(prev => ({
      ...prev,
      conditions: prev.conditions.filter(c => c.id !== id)
    }));
  };

  // Delete action
  const deleteAction = (id: string) => {
    setRule(prev => ({
      ...prev,
      actions: prev.actions.filter(a => a.id !== id)
    }));
  };

  // Save the rule
  const saveRule = () => {
    const errors = validateRule(rule);
    if (errors.length === 0) {
      console.log('Saving validated rule:', rule);
      if (onSave) {
        onSave(rule);
      }
    } else {
      console.log('Cannot save rule with validation errors:', errors);
    }
  };

  const hasRuleErrors = validationErrors.some(e => e.type === 'rule');
  const canSave = validationErrors.length === 0;

  return (
    <DndProvider backend={HTML5Backend}>
      <Stack direction="vertical" spacing="lg">
        {/* Rule header */}
        <Card className="p-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Rule Name
              </label>
              <Input
                value={rule.name}
                onChange={(e) => setRule(prev => ({ ...prev, name: e.target.value }))}
                className={`w-full ${
                  validationErrors.some(e => e.type === 'rule' && e.field === 'name') 
                    ? 'border-red-500' : ''
                }`}
                placeholder="Enter rule name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Description
              </label>
              <Input
                value={rule.description}
                onChange={(e) => setRule(prev => ({ ...prev, description: e.target.value }))}
                className={`w-full ${
                  validationErrors.some(e => e.type === 'rule' && e.field === 'description') 
                    ? 'border-red-500' : ''
                }`}
                placeholder="Describe what this rule does"
              />
            </div>
          </div>
        </Card>
        
        {/* Validation errors summary */}
        {validationErrors.length > 0 && (
          <Card className="p-4 border-red-500/50 bg-red-500/10">
            <div className="space-y-2">
              <h4 className="text-red-400 font-semibold">Validation Errors:</h4>
              <div className="text-sm text-red-300 space-y-1">
                {validationErrors.map((error, index) => (
                  <div key={index}>
                    • {error.message}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}
        
        {/* Rule builder canvas */}
        <Card className="p-4">
          <div className="mb-4 flex justify-between items-center">
            <h3 className="text-lg font-semibold">Visual Rule Designer</h3>
            <div className="text-sm text-gray-400">
              Conditions: {rule.conditions.length} | Actions: {rule.actions.length}
            </div>
          </div>
          
          <div 
            ref={drop}
            className={`relative min-h-[500px] bg-gray-900 rounded-lg border-2 border-dashed transition-colors ${
              canDrop && isOver 
                ? 'border-blue-400 bg-blue-500/5' 
                : 'border-gray-700'
            } overflow-hidden`}
            style={{ width: canvasSize.width, height: canvasSize.height }}
          >
            {/* Grid background */}
            <div 
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `
                  linear-gradient(to right, #374151 1px, transparent 1px),
                  linear-gradient(to bottom, #374151 1px, transparent 1px)
                `,
                backgroundSize: '20px 20px'
              }}
            />
            
            {/* Instructions when empty */}
            {rule.conditions.length === 0 && rule.actions.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <p className="text-lg mb-2">Drag and drop to build your rule</p>
                  <p className="text-sm">Add conditions and actions using the buttons below</p>
                </div>
              </div>
            )}
            
            {/* Render conditions */}
            {rule.conditions.map(condition => (
              <DraggableCondition
                key={condition.id}
                condition={condition}
                onUpdate={updateCondition}
                onDelete={deleteCondition}
                errors={validationErrors}
              />
            ))}
            
            {/* Render actions */}
            {rule.actions.map(action => (
              <DraggableAction
                key={action.id}
                action={action}
                onUpdate={updateAction}
                onDelete={deleteAction}
                errors={validationErrors}
              />
            ))}
          </div>
        </Card>
        
        {/* Action buttons */}
        <div className="flex justify-between items-center">
          <div className="flex space-x-2">
            <Button variant="outline" onClick={addCondition}>
              + Add Condition
            </Button>
            <Button variant="outline" onClick={addAction}>
              + Add Action
            </Button>
          </div>
          
          <div className="flex space-x-2">
            {onCancel && (
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button 
              onClick={saveRule}
              disabled={!canSave}
              className={`${
                canSave 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-gray-600 cursor-not-allowed'
              }`}
            >
              {canSave ? 'Save Rule' : `Fix ${validationErrors.length} Error(s)`}
            </Button>
          </div>
        </div>
      </Stack>
    </DndProvider>
  );
};

