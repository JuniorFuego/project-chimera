import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Container, Grid, Stack } from '../layout';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: React.forwardRef(({ children, variants, initial, animate, transition, whileHover, whileTap, ...props }: any, ref: any) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )),
  },
}));

describe('Layout Components', () => {
  describe('Container', () => {
    it('renders with default props', () => {
      render(<Container>Container content</Container>);
      expect(screen.getByText('Container content')).toBeInTheDocument();
    });

    it('applies different size classes', () => {
      const { container } = render(<Container size="sm">Small Container</Container>);
      const containerElement = container.firstChild;
      expect(containerElement).toHaveClass('max-w-sm');
    });

    it('applies custom padding', () => {
      const { container } = render(<Container padding="lg">Padded Container</Container>);
      const containerElement = container.firstChild;
      expect(containerElement).toHaveClass('px-8', 'py-6');
    });

    it('centers content when centered prop is true', () => {
      const { container } = render(<Container centered>Centered Container</Container>);
      const containerElement = container.firstChild;
      expect(containerElement).toHaveClass('mx-auto');
    });
  });

  describe('Grid', () => {
    it('renders with default props', () => {
      render(
        <Grid>
          <div>Item 1</div>
          <div>Item 2</div>
        </Grid>
      );
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    it('applies responsive column classes', () => {
      const { container } = render(
        <Grid cols={{ xs: 1, md: 2, lg: 3 }}>
          <div>Item 1</div>
        </Grid>
      );
      const gridElement = container.firstChild;
      expect(gridElement).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3');
    });

    it('applies gap classes', () => {
      const { container } = render(
        <Grid gap="lg">
          <div>Item 1</div>
        </Grid>
      );
      const gridElement = container.firstChild;
      expect(gridElement).toHaveClass('gap-8');
    });
  });

  describe('Stack', () => {
    it('renders with default props', () => {
      render(
        <Stack>
          <div>Item 1</div>
          <div>Item 2</div>
        </Stack>
      );
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    it('applies direction classes', () => {
      const { container } = render(
        <Stack direction="horizontal">
          <div>Item 1</div>
        </Stack>
      );
      const stackElement = container.firstChild;
      expect(stackElement).toHaveClass('flex-row');
    });

    it('applies alignment and justification classes', () => {
      const { container } = render(
        <Stack align="center" justify="between">
          <div>Item 1</div>
        </Stack>
      );
      const stackElement = container.firstChild;
      expect(stackElement).toHaveClass('items-center', 'justify-between');
    });

    it('applies wrap when wrap prop is true', () => {
      const { container } = render(
        <Stack wrap>
          <div>Item 1</div>
        </Stack>
      );
      const stackElement = container.firstChild;
      expect(stackElement).toHaveClass('flex-wrap');
    });
  });
});