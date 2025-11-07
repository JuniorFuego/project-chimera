import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Input } from './Input';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    input: React.forwardRef(({ children, variants, initial, whileHover, whileTap, animate, transition, ...props }: any, ref: any) => (
      <input ref={ref} {...props}>
        {children}
      </input>
    )),
    div: React.forwardRef(({ children, variants, initial, whileHover, whileTap, animate, transition, ...props }: any, ref: any) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )),
  },
}));

describe('Input', () => {
  it('renders with default props', () => {
    render(<Input placeholder="Enter text" />);
    const input = screen.getByPlaceholderText('Enter text');
    expect(input).toBeInTheDocument();
  });

  it('renders with label', () => {
    render(<Input label="Username" placeholder="Enter username" />);
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(screen.getByText('Username')).toBeInTheDocument();
  });

  it('renders with helper text', () => {
    render(<Input helperText="This field is required" placeholder="Enter text" />);
    expect(screen.getByText('This field is required')).toBeInTheDocument();
  });

  it('renders with error state', () => {
    render(<Input error helperText="Error message" placeholder="Enter text" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('handles input changes', () => {
    const handleChange = jest.fn();
    render(<Input onChange={handleChange} placeholder="Enter text" />);
    
    const input = screen.getByPlaceholderText('Enter text');
    fireEvent.change(input, { target: { value: 'test value' } });
    
    expect(handleChange).toHaveBeenCalled();
  });

  it('handles focus and blur events', () => {
    const handleFocus = jest.fn();
    const handleBlur = jest.fn();
    
    render(
      <Input 
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="Enter text"
      />
    );
    
    const input = screen.getByPlaceholderText('Enter text');
    
    fireEvent.focus(input);
    expect(handleFocus).toHaveBeenCalled();
    
    fireEvent.blur(input);
    expect(handleBlur).toHaveBeenCalled();
  });

  it('renders with start and end icons', () => {
    const StartIcon = () => <span data-testid="start-icon">Start</span>;
    const EndIcon = () => <span data-testid="end-icon">End</span>;
    
    render(
      <Input 
        startIcon={<StartIcon />}
        endIcon={<EndIcon />}
        placeholder="Enter text"
      />
    );
    
    expect(screen.getByTestId('start-icon')).toBeInTheDocument();
    expect(screen.getByTestId('end-icon')).toBeInTheDocument();
  });

  it('is disabled when disabled prop is true', () => {
    render(<Input disabled placeholder="Disabled input" />);
    const input = screen.getByPlaceholderText('Disabled input');
    expect(input).toBeDisabled();
  });

  it('renders different variants', () => {
    const { rerender } = render(<Input variant="default" placeholder="Default" />);
    expect(screen.getByPlaceholderText('Default')).toBeInTheDocument();

    rerender(<Input variant="filled" placeholder="Filled" />);
    expect(screen.getByPlaceholderText('Filled')).toBeInTheDocument();

    rerender(<Input variant="cosmic" placeholder="Cosmic" />);
    expect(screen.getByPlaceholderText('Cosmic')).toBeInTheDocument();
  });
});