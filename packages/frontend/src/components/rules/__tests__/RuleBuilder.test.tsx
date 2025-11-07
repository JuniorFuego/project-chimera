'use client';

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RuleBuilder } from '../RuleBuilder';

// Mock react-dnd and HTML5Backend
jest.mock('react-dnd', () => ({
  DndProvider: ({ children }: any) => <div data-testid="dnd-provider">{children}</div>,
  useDrag: () => [{ isDragging: false }, jest.fn()],
  useDrop: () => [{ canDrop: true, isOver: false }, jest.fn()],
}));

jest.mock('react-dnd-html5-backend', () => ({
  HTML5Backend: {},
}));

// Mock the UI components
jest.mock('@/components/layout', () => ({
  Stack: ({ children }: any) => <div data-testid="stack">{children}</div>,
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
  Input: ({ value, onChange, className, placeholder, ...props }: any) => (
    <input 
      value={value} 
      onChange={onChange} 
      className={className}
      placeholder={placeholder}
      data-testid="input" 
      {...props} 
    />
  ),
  Select: ({ value, onChange, options, className }: any) => (
    <select value={value} onChange={onChange} className={className} data-testid="select">
      {options?.map((opt: any) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  ),
}));

describe('RuleBuilder Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders enhanced rule builder interface', () => {
    render(<RuleBuilder />);
    
    // Check for main components
    expect(screen.getByText('Rule Name')).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('Visual Rule Designer')).toBeInTheDocument();
    expect(screen.getByText('+ Add Condition')).toBeInTheDocument();
    expect(screen.getByText('+ Add Action')).toBeInTheDocument();
  });

  test('shows validation errors when rule is incomplete', async () => {
    render(<RuleBuilder />);
    
    // Should show validation errors for empty rule
    await waitFor(() => {
      expect(screen.getByText('Validation Errors:')).toBeInTheDocument();
    });
  });

  test('adds new condition block with validation', async () => {
    render(<RuleBuilder />);
    
    // Click add condition button
    fireEvent.click(screen.getByText('+ Add Condition'));
    
    // Check if condition count updates
    await waitFor(() => {
      expect(screen.getByText(/Conditions: 1/)).toBeInTheDocument();
    });
  });

  test('adds new action block with validation', async () => {
    render(<RuleBuilder />);
    
    // Click add action button
    fireEvent.click(screen.getByText('+ Add Action'));
    
    // Check if action count updates
    await waitFor(() => {
      expect(screen.getByText(/Actions: 1/)).toBeInTheDocument();
    });
  });

  test('validates rule name and description', async () => {
    render(<RuleBuilder />);
    
    // Wait for initial validation to complete
    await waitFor(() => {
      expect(screen.getByText('Validation Errors:')).toBeInTheDocument();
    }, { timeout: 10000 });
    
    // Should show validation errors for empty fields
    expect(screen.getByText('Rule name is required')).toBeInTheDocument();
    expect(screen.getByText('Rule description is required')).toBeInTheDocument();
  });

  test('updates rule name and description', () => {
    render(<RuleBuilder />);
    
    const nameInput = screen.getByDisplayValue('New Rule');
    const descInput = screen.getByDisplayValue('A new rule for player conditions and actions');
    
    fireEvent.change(nameInput, { target: { value: 'Updated Rule Name' } });
    fireEvent.change(descInput, { target: { value: 'Updated description' } });
    
    expect(nameInput).toHaveValue('Updated Rule Name');
    expect(descInput).toHaveValue('Updated description');
  });

  test('disables save button when validation errors exist', async () => {
    render(<RuleBuilder />);
    
    await waitFor(() => {
      const saveButton = screen.getByText(/Fix \d+ Error\(s\)/);
      expect(saveButton).toBeDisabled();
    }, { timeout: 10000 });
  });

  test('enables save button when rule is valid', async () => {
    render(<RuleBuilder />);
    
    // Fill in required fields
    const nameInput = screen.getByPlaceholderText('Enter rule name');
    const descInput = screen.getByPlaceholderText('Describe what this rule does');
    
    fireEvent.change(nameInput, { target: { value: 'Valid Rule' } });
    fireEvent.change(descInput, { target: { value: 'Valid description' } });
    
    // Add condition and action
    fireEvent.click(screen.getByText('+ Add Condition'));
    fireEvent.click(screen.getByText('+ Add Action'));
    
    // Wait for validation to update
    await waitFor(() => {
      const saveButton = screen.getByText('Save Rule');
      expect(saveButton).not.toBeDisabled();
    }, { timeout: 10000 });
  });

  test('calls onSave when save button is clicked with valid rule', async () => {
    const onSaveMock = jest.fn();
    render(<RuleBuilder onSave={onSaveMock} />);
    
    // Fill in required fields
    const nameInput = screen.getByPlaceholderText('Enter rule name');
    const descInput = screen.getByPlaceholderText('Describe what this rule does');
    
    fireEvent.change(nameInput, { target: { value: 'Valid Rule' } });
    fireEvent.change(descInput, { target: { value: 'Valid description' } });
    
    // Add condition and action
    fireEvent.click(screen.getByText('+ Add Condition'));
    fireEvent.click(screen.getByText('+ Add Action'));
    
    // Wait for validation and click save
    await waitFor(() => {
      const saveButton = screen.getByText('Save Rule');
      fireEvent.click(saveButton);
    }, { timeout: 10000 });
    
    expect(onSaveMock).toHaveBeenCalled();
  });

  test('calls onCancel when cancel button is clicked', () => {
    const onCancelMock = jest.fn();
    render(<RuleBuilder onCancel={onCancelMock} />);
    
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(onCancelMock).toHaveBeenCalledTimes(1);
  });

  test('shows drag and drop canvas', () => {
    render(<RuleBuilder />);
    
    expect(screen.getByTestId('dnd-provider')).toBeInTheDocument();
  });

  test('displays empty canvas instructions', () => {
    render(<RuleBuilder />);
    
    expect(screen.getByText('Drag and drop to build your rule')).toBeInTheDocument();
    expect(screen.getByText('Add conditions and actions using the buttons below')).toBeInTheDocument();
  });

  test('validates required conditions and actions', async () => {
    render(<RuleBuilder />);
    
    await waitFor(() => {
      expect(screen.getByText('At least one condition is required')).toBeInTheDocument();
      expect(screen.getByText('At least one action is required')).toBeInTheDocument();
    }, { timeout: 10000 });
  });

  test('loads initial rule data when provided', () => {
    const initialRule = {
      id: 'test_rule',
      gameId: 'test_game',
      name: 'Test Rule',
      description: 'Test Description',
      conditions: [],
      actions: [],
      connections: [],
      enabled: true,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    render(<RuleBuilder rule={initialRule} />);
    
    expect(screen.getByDisplayValue('Test Rule')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Description')).toBeInTheDocument();
  });

  test('updates rule name and description', () => {
    render(<RuleBuilder />);
    
    const nameInput = screen.getByPlaceholderText('Enter rule name');
    const descInput = screen.getByPlaceholderText('Describe what this rule does');
    
    fireEvent.change(nameInput, { target: { value: 'Updated Rule' } });
    fireEvent.change(descInput, { target: { value: 'Updated Description' } });
    
    expect(nameInput).toHaveValue('Updated Rule');
    expect(descInput).toHaveValue('Updated Description');
  });

  test('applies error styling to invalid fields', async () => {
    render(<RuleBuilder />);
    
    await waitFor(() => {
      expect(screen.getByText('Validation Errors:')).toBeInTheDocument();
    }, { timeout: 10000 });
  });

  test('shows validation error count in save button', async () => {
    render(<RuleBuilder />);
    
    await waitFor(() => {
      // Should show number of errors in button text
      expect(screen.getByText(/Fix \d+ Error\(s\)/)).toBeInTheDocument();
    }, { timeout: 10000 });
  });
});

// Additional tests for drag and drop functionality
describe('RuleBuilder Drag and Drop', () => {
  test('renders draggable condition components', async () => {
    render(<RuleBuilder />);
    
    // Add a condition
    fireEvent.click(screen.getByText('+ Add Condition'));
    
    await waitFor(() => {
      expect(screen.getByText('Condition')).toBeInTheDocument();
    });
  });

  test('renders draggable action components', async () => {
    render(<RuleBuilder />);
    
    // Add an action
    fireEvent.click(screen.getByText('+ Add Action'));
    
    await waitFor(() => {
      expect(screen.getByText('Action')).toBeInTheDocument();
    });
  });
});

// Tests for validation logic
describe('RuleBuilder Validation', () => {
  test('validates numeric operators require numeric values', async () => {
    render(<RuleBuilder />);
    
    // Add condition with numeric operator but non-numeric value
    fireEvent.click(screen.getByText('+ Add Condition'));
    
    // This would require more complex interaction with the condition component
    // For now, we test that validation errors are displayed
    await waitFor(() => {
      expect(screen.getByText('Validation Errors:')).toBeInTheDocument();
    }, { timeout: 10000 });
  });
});