'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input, Select } from '@/components/ui/Form';

// Mock Player Data Types
interface MockPlayerData {
  id: string;
  walletAddress: string;
  displayName: string;
  level: number;
  experience: number;
  gamesPlayed: string[];
  achievements: string[];
  assets: MockAsset[];
  stats: Record<string, number>;
  lastActivity: Date;
}

interface MockAsset {
  id: string;
  type: string;
  name: string;
  game: string;
  rarity: string;
  attributes: Record<string, any>;
}

interface RuleTestResult {
  conditionResults: ConditionResult[];
  actionResults: ActionResult[];
  overallResult: boolean;
  executionTime: number;
  logs: string[];
}

interface ConditionResult {
  conditionId: string;
  result: boolean;
  actualValue: any;
  expectedValue: any;
  operator: string;
  field: string;
}

interface ActionResult {
  actionId: string;
  executed: boolean;
  result: any;
  error?: string;
}

// Sample player profiles for testing
const SAMPLE_PLAYERS: MockPlayerData[] = [
  {
    id: 'player_1',
    walletAddress: 'cosmos1abc123def456',
    displayName: 'Nova Explorer',
    level: 25,
    experience: 15420,
    gamesPlayed: ['stellar-conquest', 'nebula-raiders'],
    achievements: ['first_kill', 'level_10', 'boss_defeat_dragon'],
    assets: [
      {
        id: 'weapon_001',
        type: 'weapon',
        name: 'Cosmic Blade',
        game: 'stellar-conquest',
        rarity: 'legendary',
        attributes: { damage: 150, durability: 98 }
      },
      {
        id: 'achievement_001',
        type: 'achievement',
        name: 'Dragon Slayer',
        game: 'stellar-conquest',
        rarity: 'epic',
        attributes: { completionDate: '2024-01-15' }
      }
    ],
    stats: {
      'stellar-conquest.kills': 234,
      'stellar-conquest.deaths': 12,
      'nebula-raiders.score': 89500,
      'total_playtime': 450
    },
    lastActivity: new Date('2024-01-20')
  },
  {
    id: 'player_2',
    walletAddress: 'cosmos1xyz789uvw456',
    displayName: 'Stellar Warrior',
    level: 42,
    experience: 35800,
    gamesPlayed: ['stellar-conquest', 'nebula-raiders', 'cosmic-forge'],
    achievements: ['first_kill', 'level_10', 'level_25', 'level_40', 'master_crafter'],
    assets: [
      {
        id: 'armor_001',
        type: 'armor',
        name: 'Starforge Plate',
        game: 'cosmic-forge',
        rarity: 'mythic',
        attributes: { defense: 200, weight: 45 }
      }
    ],
    stats: {
      'stellar-conquest.kills': 1205,
      'stellar-conquest.deaths': 89,
      'cosmic-forge.items_crafted': 156,
      'total_playtime': 1250
    },
    lastActivity: new Date('2024-01-22')
  },
  {
    id: 'player_3',
    walletAddress: 'cosmos1qrs345mno789',
    displayName: 'Cosmic Newbie',
    level: 3,
    experience: 890,
    gamesPlayed: ['stellar-conquest'],
    achievements: ['first_kill'],
    assets: [],
    stats: {
      'stellar-conquest.kills': 5,
      'stellar-conquest.deaths': 15,
      'total_playtime': 25
    },
    lastActivity: new Date('2024-01-23')
  }
];

interface RuleTestSimulatorProps {
  rule: any; // CScriptRule from the main editor
  onClose?: () => void;
}

/**
 * Rule Test Simulator Component
 * Allows testing rules against sample player data
 */
export function RuleTestSimulator({ rule, onClose }: RuleTestSimulatorProps) {
  const [selectedPlayer, setSelectedPlayer] = useState<MockPlayerData>(SAMPLE_PLAYERS[0]);
  const [testResults, setTestResults] = useState<RuleTestResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [customPlayerData, setCustomPlayerData] = useState<Partial<MockPlayerData>>({});
  const [useCustomPlayer, setUseCustomPlayer] = useState(false);

  // Simulate rule execution
  const executeRule = async (playerData: MockPlayerData): Promise<RuleTestResult> => {
    const startTime = Date.now();
    const logs: string[] = [];
    const conditionResults: ConditionResult[] = [];
    const actionResults: ActionResult[] = [];

    logs.push(`Starting rule execution for player: ${playerData.displayName}`);
    logs.push(`Player level: ${playerData.level}, Experience: ${playerData.experience}`);

    // Evaluate conditions
    let allConditionsMet = true;
    const conditions = rule.conditions || [];
    for (const condition of conditions) {
      const result = await evaluateCondition(condition, playerData, logs);
      conditionResults.push(result);
      if (!result.result) {
        allConditionsMet = false;
      }
    }

    logs.push(`Condition evaluation complete. All conditions met: ${allConditionsMet}`);

    // Execute actions if conditions are met
    if (allConditionsMet) {
      logs.push('Executing actions...');
      const actions = rule.actions || [];
      for (const action of actions) {
        const result = await executeAction(action, playerData, logs);
        actionResults.push(result);
      }
    } else {
      logs.push('Skipping actions - not all conditions were met');
    }

    const executionTime = Date.now() - startTime;
    logs.push(`Rule execution completed in ${executionTime}ms`);

    return {
      conditionResults,
      actionResults,
      overallResult: allConditionsMet,
      executionTime,
      logs
    };
  };

  // Evaluate a single condition
  const evaluateCondition = async (
    condition: any, 
    playerData: MockPlayerData, 
    logs: string[]
  ): Promise<ConditionResult> => {
    logs.push(`Evaluating condition: ${condition.type} ${condition.operator} ${condition.value}`);
    
    let actualValue: any;
    let result = false;

    try {
      switch (condition.type) {
        case 'player_stat':
          actualValue = getNestedValue(playerData, condition.field) || playerData.stats[condition.field];
          break;
        case 'achievement':
          actualValue = playerData.achievements.includes(condition.field);
          break;
        case 'game_event':
          actualValue = playerData.gamesPlayed.includes(condition.field);
          break;
        case 'time_based':
          actualValue = new Date().getTime() - playerData.lastActivity.getTime();
          break;
        case 'asset_owned':
          actualValue = playerData.assets.some(asset => 
            asset.type === condition.field || asset.id === condition.field
          );
          break;
        default:
          actualValue = null;
      }

      // Apply operator
      switch (condition.operator) {
        case 'equals':
          result = actualValue == condition.value;
          break;
        case 'greater_than':
          result = Number(actualValue) > Number(condition.value);
          break;
        case 'less_than':
          result = Number(actualValue) < Number(condition.value);
          break;
        case 'contains':
          result = String(actualValue).includes(String(condition.value));
          break;
        case 'exists':
          result = actualValue !== null && actualValue !== undefined;
          break;
      }

      logs.push(`  Result: ${actualValue} ${condition.operator} ${condition.value} = ${result}`);
    } catch (error) {
      logs.push(`  Error evaluating condition: ${error}`);
      result = false;
    }

    return {
      conditionId: condition.id,
      result,
      actualValue,
      expectedValue: condition.value,
      operator: condition.operator,
      field: condition.field
    };
  };

  // Execute a single action
  const executeAction = async (
    action: any, 
    playerData: MockPlayerData, 
    logs: string[]
  ): Promise<ActionResult> => {
    logs.push(`Executing action: ${action.type}`);
    
    try {
      let result: any = null;

      switch (action.type) {
        case 'mint_achievement':
          result = {
            achievementId: action.parameters.achievementId,
            mintedTo: playerData.walletAddress,
            timestamp: new Date().toISOString()
          };
          logs.push(`  Achievement ${action.parameters.achievementId} minted to ${playerData.walletAddress}`);
          break;

        case 'grant_access':
          result = {
            accessGranted: action.parameters.accessType || 'unknown',
            player: playerData.walletAddress,
            expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          };
          logs.push(`  Access granted: ${action.parameters.accessType}`);
          break;

        case 'update_stat':
          const currentValue = playerData.stats[action.parameters.statName] || 0;
          const newValue = currentValue + (action.parameters.value || 0);
          result = {
            statName: action.parameters.statName,
            oldValue: currentValue,
            newValue: newValue,
            change: action.parameters.value
          };
          logs.push(`  Stat ${action.parameters.statName}: ${currentValue} → ${newValue}`);
          break;

        case 'trigger_event':
          result = {
            eventType: action.parameters.eventType || 'custom_event',
            triggered: true,
            timestamp: new Date().toISOString(),
            data: action.parameters
          };
          logs.push(`  Event triggered: ${action.parameters.eventType}`);
          break;

        default:
          result = { message: 'Unknown action type' };
          logs.push(`  Warning: Unknown action type ${action.type}`);
      }

      return {
        actionId: action.id,
        executed: true,
        result
      };
    } catch (error) {
      logs.push(`  Error executing action: ${error}`);
      return {
        actionId: action.id,
        executed: false,
        result: null,
        error: String(error)
      };
    }
  };

  // Helper function to get nested object values
  const getNestedValue = (obj: any, path: string): any => {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  };

  // Run the test
  const runTest = async () => {
    setIsRunning(true);
    setTestResults(null);
    
    try {
      const playerToTest = useCustomPlayer ? 
        { ...SAMPLE_PLAYERS[0], ...customPlayerData } as MockPlayerData : 
        selectedPlayer;
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const results = await executeRule(playerToTest);
      setTestResults(results);
    } catch (error) {
      console.error('Test execution failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Stack direction="vertical" spacing="lg" className="max-h-[80vh] overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold">Rule Test Simulator</h2>
          <p className="text-gray-400 text-sm">Test your rule against sample or custom player data</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            ✕
          </button>
        )}
      </div>

      {/* Rule Summary */}
      <Card variant="outlined" size="md">
        <Stack direction="vertical" spacing="sm">
          <h3 className="font-semibold">Rule: {rule.name || 'Untitled Rule'}</h3>
          <div className="text-sm text-gray-400">
            <span>{(rule.conditions || []).length} condition(s), {(rule.actions || []).length} action(s)</span>
          </div>
          {rule.description && (
            <p className="text-sm text-gray-300">{rule.description}</p>
          )}
        </Stack>
      </Card>

      {/* Player Selection */}
      <Card variant="cosmic" size="md" glowing>
        <Stack direction="vertical" spacing="lg">
          <h3 className="font-semibold">Test Data Selection</h3>
          
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="radio"
                checked={!useCustomPlayer}
                onChange={() => setUseCustomPlayer(false)}
                className="text-blue-500"
              />
              <span>Sample Player</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="radio"
                checked={useCustomPlayer}
                onChange={() => setUseCustomPlayer(true)}
                className="text-blue-500"
              />
              <span>Custom Data</span>
            </label>
          </div>

          {!useCustomPlayer ? (
            <Select
              id="player-select"
              label="Select Sample Player"
              value={selectedPlayer.id}
              onChange={(e) => {
                const player = SAMPLE_PLAYERS.find(p => p.id === e.target.value);
                if (player) setSelectedPlayer(player);
              }}
              options={SAMPLE_PLAYERS.map(player => ({
                value: player.id,
                label: `${player.displayName} (Level ${player.level})`
              }))}
            />
          ) : (
            <Grid cols={{ xs: 1, md: 2 }} gap="md">
              <Input
                id="custom-level"
                label="Player Level"
                type="number"
                value={customPlayerData.level || ''}
                onChange={(e) => setCustomPlayerData(prev => ({ 
                  ...prev, 
                  level: parseInt(e.target.value) || 0 
                }))}
                placeholder="25"
              />
              <Input
                id="custom-experience"
                label="Experience"
                type="number"
                value={customPlayerData.experience || ''}
                onChange={(e) => setCustomPlayerData(prev => ({ 
                  ...prev, 
                  experience: parseInt(e.target.value) || 0 
                }))}
                placeholder="15420"
              />
            </Grid>
          )}

          <div className="bg-gray-800/50 p-3 rounded border border-gray-600/30">
            <h4 className="text-sm font-medium mb-2">Player Preview:</h4>
            <div className="text-xs text-gray-300 space-y-1">
              {!useCustomPlayer ? (
                <>
                  <div>Name: {selectedPlayer.displayName}</div>
                  <div>Level: {selectedPlayer.level}</div>
                  <div>Experience: {selectedPlayer.experience.toLocaleString()}</div>
                  <div>Games: {selectedPlayer.gamesPlayed.join(', ')}</div>
                  <div>Achievements: {selectedPlayer.achievements.length}</div>
                </>
              ) : (
                <>
                  <div>Level: {customPlayerData.level || 0}</div>
                  <div>Experience: {(customPlayerData.experience || 0).toLocaleString()}</div>
                </>
              )}
            </div>
          </div>
        </Stack>
      </Card>

      {/* Test Controls */}
      <div className="flex gap-2">
        <Button 
          variant="primary" 
          onClick={runTest}
          disabled={isRunning || (rule.conditions || []).length === 0}
          className="flex-1"
        >
          {isRunning ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Running Test...</span>
            </div>
          ) : (
            'Run Test'
          )}
        </Button>
      </div>

      {/* Test Results */}
      <AnimatePresence>
        {testResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card 
              variant="cosmic" 
              size="lg" 
              glowing
              className={testResults.overallResult ? 'border-green-500/50' : 'border-red-500/50'}
            >
              <Stack direction="vertical" spacing="lg">
                {/* Overall Result */}
                <div className="text-center">
                  <div className={`text-4xl mb-2 ${testResults.overallResult ? 'text-green-400' : 'text-red-400'}`}>
                    {testResults.overallResult ? '✅' : '❌'}
                  </div>
                  <h3 className="text-xl font-semibold">
                    {testResults.overallResult ? 'Rule Passed' : 'Rule Failed'}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Executed in {testResults.executionTime}ms
                  </p>
                </div>

                {/* Condition Results */}
                <div>
                  <h4 className="font-semibold mb-3">Condition Results</h4>
                  <Stack direction="vertical" spacing="sm">
                    {testResults.conditionResults.map(condition => (
                      <div 
                        key={condition.conditionId}
                        className={`p-3 rounded border ${
                          condition.result 
                            ? 'border-green-500/30 bg-green-500/10' 
                            : 'border-red-500/30 bg-red-500/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {condition.field} {condition.operator} {condition.expectedValue}
                          </span>
                          <span className={`text-sm ${condition.result ? 'text-green-400' : 'text-red-400'}`}>
                            {condition.result ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          Actual: {JSON.stringify(condition.actualValue)}
                        </div>
                      </div>
                    ))}
                  </Stack>
                </div>

                {/* Action Results */}
                {testResults.actionResults.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-3">Action Results</h4>
                    <Stack direction="vertical" spacing="sm">
                      {testResults.actionResults.map(action => (
                        <div 
                          key={action.actionId}
                          className={`p-3 rounded border ${
                            action.executed 
                              ? 'border-blue-500/30 bg-blue-500/10' 
                              : 'border-gray-500/30 bg-gray-500/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">
                              Action {action.actionId.split('_')[0]}
                            </span>
                            <span className={`text-sm ${action.executed ? 'text-blue-400' : 'text-gray-400'}`}>
                              {action.executed ? 'EXECUTED' : 'SKIPPED'}
                            </span>
                          </div>
                          {action.result && (
                            <div className="text-xs text-gray-300 mt-1 font-mono">
                              {JSON.stringify(action.result, null, 2)}
                            </div>
                          )}
                          {action.error && (
                            <div className="text-xs text-red-400 mt-1">
                              Error: {action.error}
                            </div>
                          )}
                        </div>
                      ))}
                    </Stack>
                  </div>
                )}

                {/* Execution Logs */}
                <div>
                  <h4 className="font-semibold mb-3">Execution Log</h4>
                  <div className="bg-gray-900/50 p-3 rounded border border-gray-600/30 max-h-48 overflow-y-auto">
                    <div className="text-xs font-mono text-gray-300 space-y-1">
                      {testResults.logs.map((log, index) => (
                        <div key={index} className="flex">
                          <span className="text-gray-500 mr-2">{String(index + 1).padStart(2, '0')}:</span>
                          <span>{log}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Stack>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </Stack>
  );
}