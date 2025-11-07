'use client';

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RuleTestSimulator } from '../RuleTestSimulator';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock the UI components
jest.mock('@/components/layout', () => ({
  Stack: ({ children }: any) => <div data-testid="stack">{children}</div>,
  Grid: ({ children }: any) => <div data-testid="grid">{children}</div>,
}));

jest.mock('@/components/ui', () => ({
  Card: ({ children, className }: any) => <div data-testid="card" className={className}>{children}</div>,
  Button: ({ children, onClick, disabled, className }: any) => (
    <button onClick={onClick} disabled={disabled} className={className} data-testid="button">
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/Form', () => ({
  Input: ({ value, onChange, ...props }: any) => (
    <input value={value} onChange={onChange} data-testid="input" {...props} />
  ),
  Select: ({ value, onChange, options }: any) => (
    <select value={value} onChange={onChange} data-testid="select">
      {options?.map((opt: any) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  ),
}));

describe('RuleTestSimulator Component', () => {
  const mockRule = {
    id: 'test_rule_1',
    name: 'Test Rule',
    description: 'A test rule for validation',
    conditions: [
      {
        id: 'condition_1',
        type: 'player_stat',
        field: 'level',
        operator: 'greater_than',
        value: '25',
        position: { x: 100, y: 100 }
      }
    ],
    actions: [
      {
        id: 'action_1',
        type: 'mint_achievement',
        parameters: { achievementId: 'level_master' },
        position: { x: 400, y: 100 }
      }
    ],
    connections: [],
    enabled: true
  };

  test('renders rule test simulator interface', () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    // Check for main components
    expect(screen.getByText('Rule Test Simulator')).toBeInTheDocument();
    expect(screen.getByText('Test your rule against sample or custom player data')).toBeInTheDocument();
    expect(screen.getByText('Rule: Test Rule')).toBeInTheDocument();
    expect(screen.getByText('1 condition(s), 1 action(s)')).toBeInTheDocument();
  });

  test('displays rule summary correctly', () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    expect(screen.getByText('Rule: Test Rule')).toBeInTheDocument();
    expect(screen.getByText('A test rule for validation')).toBeInTheDocument();
    expect(screen.getByText('1 condition(s), 1 action(s)')).toBeInTheDocument();
  });

  test('allows switching between sample and custom player data', () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    // Check initial state (sample player selected)
    expect(screen.getByDisplayValue('player_1')).toBeInTheDocument();
    
    // Switch to custom player
    const customRadio = screen.getByLabelText('Custom Data');
    fireEvent.click(customRadio);
    
    // Should show custom input fields
    expect(screen.getByPlaceholderText('25')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('15420')).toBeInTheDocument();
  });

  test('updates custom player data inputs', () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    // Switch to custom player
    const customRadio = screen.getByLabelText('Custom Data');
    fireEvent.click(customRadio);
    
    // Update level input
    const levelInput = screen.getByPlaceholderText('25');
    fireEvent.change(levelInput, { target: { value: '30' } });
    expect(levelInput).toHaveValue(30);
    
    // Update experience input
    const expInput = screen.getByPlaceholderText('15420');
    fireEvent.change(expInput, { target: { value: '20000' } });
    expect(expInput).toHaveValue(20000);
  });

  test('runs test simulation', async () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    render(<RuleTestSimulator rule={mockRule} />);
    
    const runButton = screen.getByText('Run Test');
    expect(runButton).not.toBeDisabled();
    
    // Click run test
    fireEvent.click(runButton);
    
    // Should show loading state
    await waitFor(() => {
      expect(screen.getByText('Running Test...')).toBeInTheDocument();
    });
    
    // Wait for test completion
    await waitFor(() => {
      expect(screen.queryByText('Running Test...')).not.toBeInTheDocument();
    }, { timeout: 3000 });
    
    consoleSpy.mockRestore();
  });

  test('disables run button when no conditions', () => {
    const ruleWithoutConditions = {
      ...mockRule,
      conditions: []
    };
    
    render(<RuleTestSimulator rule={ruleWithoutConditions} />);
    
    const runButton = screen.getByText('Run Test');
    expect(runButton).toBeDisabled();
  });

  test('displays test results after execution', async () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    const runButton = screen.getByText('Run Test');
    fireEvent.click(runButton);
    
    // Wait for results to appear
    await waitFor(() => {
      expect(screen.getByText(/Rule (Passed|Failed)/)).toBeInTheDocument();
    }, { timeout: 3000 });
    
    // Check for result sections
    expect(screen.getByText('Condition Results')).toBeInTheDocument();
    // Note: Action Results may not appear if conditions fail
    expect(screen.getByText('Execution Log')).toBeInTheDocument();
  });

  test('handles close callback', () => {
    const onCloseMock = jest.fn();
    render(<RuleTestSimulator rule={mockRule} onClose={onCloseMock} />);
    
    const closeButton = screen.getByText('✕');
    fireEvent.click(closeButton);
    
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  test('validates numeric conditions correctly', async () => {
    const numericRule = {
      ...mockRule,
      conditions: [
        {
          id: 'condition_1',
          type: 'player_stat',
          field: 'level',
          operator: 'greater_than',
          value: '20', // Player level 25 should pass this
          position: { x: 100, y: 100 }
        }
      ]
    };
    
    render(<RuleTestSimulator rule={numericRule} />);
    
    const runButton = screen.getByText('Run Test');
    fireEvent.click(runButton);
    
    // Wait for results
    await waitFor(() => {
      expect(screen.getByText('Rule Passed')).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  test('evaluates achievement conditions', async () => {
    const achievementRule = {
      ...mockRule,
      conditions: [
        {
          id: 'condition_1',
          type: 'achievement',
          field: 'first_kill',
          operator: 'exists',
          value: 'true',
          position: { x: 100, y: 100 }
        }
      ]
    };
    
    render(<RuleTestSimulator rule={achievementRule} />);
    
    const runButton = screen.getByText('Run Test');
    fireEvent.click(runButton);
    
    // Wait for results
    await waitFor(() => {
      expect(screen.getByText(/Rule (Passed|Failed)/)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  test('shows player preview information', () => {
    render(<RuleTestSimulator rule={mockRule} />);
    
    // Check for player preview section
    expect(screen.getByText('Player Preview:')).toBeInTheDocument();
    expect(screen.getByText(/Name:/)).toBeInTheDocument();
    expect(screen.getByText(/Level:/)).toBeInTheDocument();
    expect(screen.getByText(/Experience:/)).toBeInTheDocument();
  });

  test('handles error in condition evaluation gracefully', async () => {
    const errorRule = {
      ...mockRule,
      conditions: [
        {
          id: 'condition_1',
          type: 'invalid_type',
          field: 'nonexistent_field',
          operator: 'equals',
          value: 'test',
          position: { x: 100, y: 100 }
        }
      ]
    };
    
    render(<RuleTestSimulator rule={errorRule} />);
    
    const runButton = screen.getByText('Run Test');
    fireEvent.click(runButton);
    
    // Should handle errors gracefully
    await waitFor(() => {
      expect(screen.getByText(/Rule Failed/)).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});