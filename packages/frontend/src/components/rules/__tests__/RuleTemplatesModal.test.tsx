import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { RuleTemplatesModal } from '../RuleTemplatesModal';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => React.createElement('div', props, children),
  },
}));

// Mock the UI components
jest.mock('@/components/layout', () => ({
  Stack: ({ children }: any) => React.createElement('div', { 'data-testid': 'stack' }, children),
  Grid: ({ children }: any) => React.createElement('div', { 'data-testid': 'grid' }, children),
}));

jest.mock('@/components/ui', () => ({
  Card: ({ children, onClick, className }: any) => 
    React.createElement('div', { onClick, className, 'data-testid': 'card' }, children),
  Button: ({ children, onClick }: any) => 
    React.createElement('button', { onClick, 'data-testid': 'button' }, children),
}));

describe('RuleTemplatesModal Component', () => {
  const mockOnSelectTemplate = jest.fn();
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders rule templates modal interface', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Check for main components
    expect(screen.getByText('Rule Templates')).toBeInTheDocument();
    expect(screen.getByText('Choose a template to get started quickly')).toBeInTheDocument();
  });

  test('displays all predefined templates', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Check for specific template names
    expect(screen.getByText('Level Milestone Achievement')).toBeInTheDocument();
    expect(screen.getByText('Cross-Game Achievement Unlock')).toBeInTheDocument();
    expect(screen.getByText('Asset-Based Rewards')).toBeInTheDocument();
    expect(screen.getByText('Daily Login Rewards')).toBeInTheDocument();
  });

  test('calls onSelectTemplate when template is clicked', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Click on the first template card
    const templateCard = screen.getByText('Level Milestone Achievement').closest('[data-testid="card"]');
    fireEvent.click(templateCard!);
    
    // Should call onSelectTemplate with a complete rule
    expect(mockOnSelectTemplate).toHaveBeenCalledTimes(1);
    
    const calledWith = mockOnSelectTemplate.mock.calls[0][0];
    expect(calledWith).toHaveProperty('id');
    expect(calledWith).toHaveProperty('name');
    expect(calledWith).toHaveProperty('description');
    expect(calledWith).toHaveProperty('conditions');
    expect(calledWith).toHaveProperty('actions');
    expect(calledWith).toHaveProperty('connections');
    expect(calledWith.created_at).toBeInstanceOf(Date);
    expect(calledWith.updated_at).toBeInstanceOf(Date);
  });

  test('calls onClose when close button is clicked', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    const closeButton = screen.getByText('✕');
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  test('includes blank template option', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Check for blank template option
    expect(screen.getByText('Start from Scratch')).toBeInTheDocument();
    expect(screen.getByText('Create a completely custom rule')).toBeInTheDocument();
    expect(screen.getByText('Start Blank Rule')).toBeInTheDocument();
  });

  test('calls onSelectTemplate with blank rule when blank template is selected', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Click on blank template button
    const blankButton = screen.getByText('Start Blank Rule');
    fireEvent.click(blankButton);
    
    // Should call onSelectTemplate with empty rule
    expect(mockOnSelectTemplate).toHaveBeenCalledTimes(1);
    
    const calledWith = mockOnSelectTemplate.mock.calls[0][0];
    expect(calledWith.name).toBe('');
    expect(calledWith.description).toBe('');
    expect(calledWith.conditions).toEqual([]);
    expect(calledWith.actions).toEqual([]);
    expect(calledWith.connections).toEqual([]);
  });

  test('level milestone template has correct structure', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Click on level milestone template
    const templateCard = screen.getByText('Level Milestone Achievement').closest('[data-testid="card"]');
    fireEvent.click(templateCard!);
    
    const template = mockOnSelectTemplate.mock.calls[0][0];
    expect(template.name).toBe('Level Milestone Achievement');
    expect(template.conditions).toHaveLength(1);
    expect(template.actions).toHaveLength(1);
    expect(template.conditions[0].type).toBe('player_stat');
    expect(template.actions[0].type).toBe('mint_achievement');
  });

  test('all templates are enabled by default', () => {
    render(React.createElement(RuleTemplatesModal, { 
      onSelectTemplate: mockOnSelectTemplate, 
      onClose: mockOnClose 
    }));
    
    // Click on a template
    const templateCard = screen.getByText('Level Milestone Achievement').closest('[data-testid="card"]');
    fireEvent.click(templateCard!);
    
    const template = mockOnSelectTemplate.mock.calls[0][0];
    expect(template.enabled).toBe(true);
  });
});