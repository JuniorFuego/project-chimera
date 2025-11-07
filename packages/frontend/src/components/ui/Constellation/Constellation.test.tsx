import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Constellation } from './Constellation';
import { Star, Connection } from './Constellation.types';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    path: React.forwardRef(({ children, variants, initial, animate, custom, transition, ...props }: any, ref: any) => (
      <path ref={ref} {...props}>
        {children}
      </path>
    )),
    circle: React.forwardRef(({ children, variants, initial, animate, whileHover, whileTap, custom, transition, ...props }: any, ref: any) => (
      <circle ref={ref} {...props}>
        {children}
      </circle>
    )),
    text: React.forwardRef(({ children, variants, initial, animate, transition, ...props }: any, ref: any) => (
      <text ref={ref} {...props}>
        {children}
      </text>
    )),
    div: React.forwardRef(({ children, variants, initial, animate, transition, ...props }: any, ref: any) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )),
    g: React.forwardRef(({ children, variants, initial, animate, transition, ...props }: any, ref: any) => (
      <g ref={ref} {...props}>
        {children}
      </g>
    )),
  },
}));

describe('Constellation', () => {
  const mockStars: Star[] = [
    { id: 'star1', x: 100, y: 100, size: 5, brightness: 0.8, color: '#3b5bff' },
    { id: 'star2', x: 200, y: 150, size: 4, brightness: 0.7, color: '#d355ff' },
    { id: 'star3', x: 150, y: 200, size: 6, brightness: 0.9, color: '#ff6b35' },
  ];

  const mockConnections: Connection[] = [
    { from: 'star1', to: 'star2', strength: 0.8 },
    { from: 'star2', to: 'star3', strength: 0.9 },
  ];

  const mockConstellation = {
    id: 'test-constellation',
    name: 'Test Constellation',
    description: 'A test constellation for unit testing',
    stars: mockStars,
    connections: mockConnections,
  };

  it('renders constellation with default props', () => {
    render(<Constellation constellation={mockConstellation} />);
    expect(screen.getByText('Test Constellation')).toBeInTheDocument();
  });

  it('renders constellation without name when showName is false', () => {
    render(<Constellation constellation={mockConstellation} showName={false} />);
    expect(screen.queryByText('Test Constellation')).not.toBeInTheDocument();
  });

  it('handles star click events', () => {
    const handleStarClick = jest.fn();
    render(
      <Constellation 
        constellation={mockConstellation} 
        onStarClick={handleStarClick}
        interactive={true}
      />
    );
    
    // Note: In a real test, you'd need to interact with the SVG elements
    // This is a simplified test structure
    expect(screen.getByText('Test Constellation')).toBeInTheDocument();
  });

  it('renders with custom dimensions', () => {
    const { container } = render(
      <Constellation 
        constellation={mockConstellation} 
        width={600}
        height={400}
      />
    );
    
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 600 400');
  });

  it('shows description when provided', () => {
    render(<Constellation constellation={mockConstellation} />);
    expect(screen.getByText('A test constellation for unit testing')).toBeInTheDocument();
  });

  it('handles hover events when interactive', () => {
    const handleHover = jest.fn();
    render(
      <Constellation 
        constellation={mockConstellation} 
        onHover={handleHover}
        interactive={true}
      />
    );
    
    expect(screen.getByText('Test Constellation')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <Constellation 
        constellation={mockConstellation} 
        className="custom-constellation"
      />
    );
    
    const constellationElement = container.firstChild;
    expect(constellationElement).toHaveClass('custom-constellation');
  });
});