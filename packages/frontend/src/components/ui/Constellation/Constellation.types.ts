export interface Star {
  id: string;
  x: number;
  y: number;
  size: number;
  brightness: number;
  color: string;
  pulseSpeed?: number;
}

export interface Connection {
  from: string;
  to: string;
  strength: number;
  animated?: boolean;
}

export interface Constellation {
  id: string;
  name: string;
  stars: Star[];
  connections: Connection[];
  description?: string;
}

export interface ConstellationProps {
  /** The constellation data to visualize */
  constellation: Constellation;
  
  /** Width of the visualization */
  width?: number;
  
  /** Height of the visualization */
  height?: number;
  
  /** Whether to enable interactive features */
  interactive?: boolean;
  
  /** Whether to animate the constellation */
  animated?: boolean;
  
  /** Whether to show constellation name */
  showName?: boolean;
  
  /** Whether to show star labels */
  showStarLabels?: boolean;
  
  /** Callback when a star is clicked */
  onStarClick?: (star: Star) => void;
  
  /** Callback when the constellation is hovered */
  onHover?: (constellation: Constellation) => void;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Test ID for automation */
  'data-testid'?: string;
}

export interface ConstellationViewportProps {
  /** Array of constellations to display */
  constellations: Constellation[];
  
  /** Width of the viewport */
  width?: number;
  
  /** Height of the viewport */
  height?: number;
  
  /** Whether to enable zooming and panning */
  interactive?: boolean;
  
  /** Whether to animate all constellations */
  animated?: boolean;
  
  /** Whether to show background stars */
  showBackground?: boolean;
  
  /** Number of background stars */
  backgroundStars?: number;
  
  /** Additional CSS classes */
  className?: string;
}