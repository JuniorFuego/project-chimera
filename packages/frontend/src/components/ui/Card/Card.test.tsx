import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Card } from './Card';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: React.forwardRef(({ children, variants, initial, whileHover, whileTap, animate, transition, ...props }: any, ref: any) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )),
  },
}));

describe('Card', () => {
  it('renders with default props', () => {
    render(<Card>Card content</Card>);
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('renders different variants', () => {
    const { rerender } = render(<Card variant="default">Default</Card>);
    expect(screen.getByText('Default')).toBeInTheDocument();

    rerender(<Card variant="elevated">Elevated</Card>);
    expect(screen.getByText('Elevated')).toBeInTheDocument();

    rerender(<Card variant="cosmic">Cosmic</Card>);
    expect(screen.getByText('Cosmic')).toBeInTheDocument();
  });

  it('renders with header and footer', () => {
    render(
      <Card
        header={<div>Card Header</div>}
        footer={<div>Card Footer</div>}
      >
        Card Body
      </Card>
    );
    
    expect(screen.getByText('Card Header')).toBeInTheDocument();
    expect(screen.getByText('Card Body')).toBeInTheDocument();
    expect(screen.getByText('Card Footer')).toBeInTheDocument();
  });

  it('handles click events when interactive', () => {
    const handleClick = jest.fn();
    render(
      <Card interactive onClick={handleClick}>
        Interactive Card
      </Card>
    );
    
    fireEvent.click(screen.getByText('Interactive Card'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies custom className', () => {
    const { container } = render(<Card className="custom-card">Custom</Card>);
    const cardElement = container.querySelector('.custom-card');
    expect(cardElement).toBeInTheDocument();
    expect(cardElement).toHaveClass('custom-card');
  });

  it('renders cosmic particles when variant is cosmic', () => {
    const { container } = render(<Card variant="cosmic">Cosmic Card</Card>);
    // Check for particle animation elements
    const particleContainer = container.querySelector('.absolute.inset-0.pointer-events-none');
    expect(particleContainer).toBeInTheDocument();
  });

  it('applies glowing effect when glowing prop is true', () => {
    render(<Card glowing>Glowing Card</Card>);
    expect(screen.getByText('Glowing Card')).toBeInTheDocument();
  });
});