'use client';

import React from 'react';
import { Button, Card, Input, Textarea, Select, Constellation, ConstellationViewport, Container, Grid, Stack } from '@/components';

/**
 * Project Chimera - UI Component Showcase
 * 
 * This page demonstrates all the celestial-themed UI components
 * with their various variants, sizes, and interactive states.
 */
export default function HomePage() {
  const selectOptions = [
    { value: 'game1', label: 'Stellar Conquest' },
    { value: 'game2', label: 'Nebula Raiders' },
    { value: 'game3', label: 'Cosmic Empire' },
    { value: 'game4', label: 'Galaxy Wars', disabled: true },
  ];

  // Sample constellation data
  const sampleConstellations = [
    {
      id: 'orion',
      name: 'Orion Gaming Network',
      description: 'A powerful constellation of connected games',
      stars: [
        { id: 'betelgeuse', x: 80, y: 50, size: 6, brightness: 0.9, color: '#ff6b35', pulseSpeed: 3 },
        { id: 'rigel', x: 180, y: 120, size: 5, brightness: 0.8, color: '#3b5bff' },
        { id: 'bellatrix', x: 100, y: 80, size: 4, brightness: 0.7, color: '#d355ff' },
        { id: 'mintaka', x: 130, y: 90, size: 3, brightness: 0.6, color: '#00f5ff' },
        { id: 'alnitak', x: 140, y: 95, size: 3, brightness: 0.6, color: '#00f5ff' },
        { id: 'alnilam', x: 135, y: 92, size: 4, brightness: 0.7, color: '#ffd700' },
      ],
      connections: [
        { from: 'betelgeuse', to: 'bellatrix', strength: 0.8 },
        { from: 'bellatrix', to: 'mintaka', strength: 0.9 },
        { from: 'mintaka', to: 'alnilam', strength: 1.0 },
        { from: 'alnilam', to: 'alnitak', strength: 1.0 },
        { from: 'alnitak', to: 'rigel', strength: 0.8 },
      ]
    },
    {
      id: 'cassiopeia',
      name: 'Cassiopeia Chain',
      description: 'Interconnected DeFi gaming protocols',
      stars: [
        { id: 'schedar', x: 50, y: 60, size: 5, brightness: 0.8, color: '#d355ff' },
        { id: 'caph', x: 100, y: 40, size: 4, brightness: 0.7, color: '#3b5bff' },
        { id: 'gamma-cas', x: 150, y: 50, size: 6, brightness: 0.9, color: '#ff6b35', pulseSpeed: 4 },
        { id: 'ruchbah', x: 200, y: 70, size: 4, brightness: 0.7, color: '#00f5ff' },
        { id: 'segin', x: 220, y: 90, size: 3, brightness: 0.6, color: '#ffd700' },
      ],
      connections: [
        { from: 'schedar', to: 'caph', strength: 0.8 },
        { from: 'caph', to: 'gamma-cas', strength: 0.9 },
        { from: 'gamma-cas', to: 'ruchbah', strength: 0.9 },
        { from: 'ruchbah', to: 'segin', strength: 0.7 },
      ]
    },
    {
      id: 'ursa-major',
      name: 'Big Dipper Alliance',
      description: 'Major gaming guild network',
      stars: [
        { id: 'dubhe', x: 60, y: 50, size: 5, brightness: 0.8, color: '#3b5bff' },
        { id: 'merak', x: 90, y: 55, size: 4, brightness: 0.7, color: '#d355ff' },
        { id: 'phecda', x: 120, y: 65, size: 4, brightness: 0.7, color: '#00f5ff' },
        { id: 'megrez', x: 140, y: 70, size: 3, brightness: 0.6, color: '#ffd700' },
        { id: 'alioth', x: 160, y: 68, size: 5, brightness: 0.8, color: '#ff6b35' },
        { id: 'mizar', x: 180, y: 66, size: 4, brightness: 0.7, color: '#d355ff' },
        { id: 'alkaid', x: 200, y: 60, size: 4, brightness: 0.7, color: '#3b5bff', pulseSpeed: 5 },
      ],
      connections: [
        { from: 'dubhe', to: 'merak', strength: 0.9 },
        { from: 'merak', to: 'phecda', strength: 0.8 },
        { from: 'phecda', to: 'megrez', strength: 0.8 },
        { from: 'megrez', to: 'alioth', strength: 0.9 },
        { from: 'alioth', to: 'mizar', strength: 0.8 },
        { from: 'mizar', to: 'alkaid', strength: 0.8 },
      ]
    },
  ];

  return (
    <Container size="full" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="xl" animated>
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            Project Chimera
          </h1>
          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto">
            Web3 Gaming Interoperability Platform - Celestial Design System Showcase
          </p>
          <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-auto rounded-full"></div>
        </div>

        {/* Button Showcase */}
        <Container size="xl" centered>
          <Card variant="cosmic" size="lg" glowing>
            <Stack direction="vertical" spacing="lg">
              <h2 className="text-2xl font-semibold text-center mb-8">Celestial Buttons</h2>
              
              {/* Button Variants */}
              <Stack direction="vertical" spacing="md">
                <h3 className="text-lg font-medium text-gray-300">Variants</h3>
                <Stack direction="horizontal" spacing="md" wrap align="center">
                  <Button variant="primary" size="md">Primary Action</Button>
                  <Button variant="secondary" size="md">Secondary</Button>
                  <Button variant="ghost" size="md">Ghost</Button>
                  <Button variant="outline" size="md">Outline</Button>
                  <Button variant="danger" size="md">Danger</Button>
                </Stack>
              </Stack>

              {/* Button Sizes */}
              <Stack direction="vertical" spacing="md">
                <h3 className="text-lg font-medium text-gray-300">Sizes</h3>
                <Stack direction="horizontal" spacing="md" wrap align="center">
                  <Button variant="primary" size="sm">Small</Button>
                  <Button variant="primary" size="md">Medium</Button>
                  <Button variant="primary" size="lg">Large</Button>
                  <Button variant="primary" size="xl">Extra Large</Button>
                </Stack>
              </Stack>

              {/* Button States */}
              <Stack direction="vertical" spacing="md">
                <h3 className="text-lg font-medium text-gray-300">States</h3>
                <Stack direction="horizontal" spacing="md" wrap align="center">
                  <Button variant="primary" loading>Loading</Button>
                  <Button variant="secondary" disabled>Disabled</Button>
                  <Button variant="outline" startIcon={<StarIcon />}>With Start Icon</Button>
                  <Button variant="ghost" endIcon={<ArrowIcon />}>With End Icon</Button>
                </Stack>
              </Stack>
            </Stack>
          </Card>
        </Container>

        {/* Card Showcase */}
        <Container size="xl" centered>
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold text-center">Cosmic Cards</h2>
            
            <Grid cols={{xs: 1, sm: 2, lg: 3}} gap="lg" animated>
              <Card variant="default" interactive>
                <h3 className="text-lg font-semibold mb-2">Default Card</h3>
                <p className="text-gray-400">A standard card with hover effects and subtle cosmic styling.</p>
              </Card>

              <Card variant="elevated" interactive glowing>
                <h3 className="text-lg font-semibold mb-2">Elevated Card</h3>
                <p className="text-gray-400">Enhanced with elevation shadows and glow effects for emphasis.</p>
              </Card>

              <Card variant="outlined" interactive>
                <h3 className="text-lg font-semibold mb-2">Outlined Card</h3>
                <p className="text-gray-400">Clean outline design with minimal background styling.</p>
              </Card>

              <Card variant="glass" interactive>
                <h3 className="text-lg font-semibold mb-2">Glass Card</h3>
                <p className="text-gray-400">Beautiful glass morphism effect with backdrop blur.</p>
              </Card>

              <Card variant="cosmic" interactive glowing>
                <h3 className="text-lg font-semibold mb-2">Cosmic Card</h3>
                <p className="text-gray-400">Ultimate cosmic design with animated particles and gradients.</p>
              </Card>

              <Card 
                variant="elevated" 
                interactive 
                header={
                  <Stack direction="horizontal" justify="between" align="center">
                    <h3 className="font-semibold">Game Stats</h3>
                    <span className="text-blue-400 text-sm">Live</span>
                  </Stack>
                }
                footer={
                  <Stack direction="horizontal" justify="between" align="center" className="text-sm text-gray-400">
                    <span>Updated 2 min ago</span>
                    <span>🎮 Active</span>
                  </Stack>
                }
              >
                <Stack direction="vertical" spacing="sm">
                  <Stack direction="horizontal" justify="between">
                    <span className="text-gray-400">Players Online:</span>
                    <span className="text-green-400 font-medium">1,247</span>
                  </Stack>
                  <Stack direction="horizontal" justify="between">
                    <span className="text-gray-400">Active Games:</span>
                    <span className="text-blue-400 font-medium">89</span>
                  </Stack>
                </Stack>
              </Card>
            </Grid>
          </Stack>
        </Container>

      {/* Constellation Showcase */}
      <Card variant="cosmic" size="lg" glowing className="max-w-6xl mx-auto">
        <div className="space-y-8">
          <h2 className="text-2xl font-semibold text-center">Gaming Constellation Networks</h2>
          <p className="text-gray-400 text-center max-w-2xl mx-auto">
            Visualize interconnected gaming ecosystems as celestial constellations. 
            Each star represents a game, and connections show interoperability pathways.
          </p>
          
          {/* Individual Constellation Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Constellation
              constellation={sampleConstellations[0]}
              width={350}
              height={250}
              interactive={true}
              animated={true}
              showName={true}
              className="bg-gray-900/30"
            />
            
            <div className="flex flex-col justify-center space-y-4">
              <h3 className="text-xl font-semibold">Interactive Star Maps</h3>
              <ul className="space-y-2 text-gray-400">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                  Hover over stars to see details
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                  Animated connection pathways
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                  Pulsing stars indicate active nodes
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-cyan-400 rounded-full"></span>
                  Real-time network visualization
                </li>
              </ul>
            </div>
          </div>

          {/* Full Constellation Viewport */}
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-center mb-6">Complete Gaming Universe</h3>
            <ConstellationViewport
              constellations={sampleConstellations}
              width={800}
              height={500}
              interactive={true}
              animated={true}
              showBackground={true}
              backgroundStars={150}
              className="mx-auto"
            />
          </div>
        </div>
      </Card>

      {/* Form Showcase */}
      <Card variant="glass" size="lg" className="max-w-4xl mx-auto">
        <div className="space-y-8">
          <h2 className="text-2xl font-semibold text-center">Celestial Forms</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column */}
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-300">Input Variants</h3>
              
              <Input
                variant="default"
                label="Default Input"
                placeholder="Enter your username"
                helperText="This is a default input field"
              />

              <Input
                variant="filled"
                label="Filled Input"
                placeholder="Enter your email"
                type="email"
                startIcon={<MailIcon />}
                helperText="Filled variant with start icon"
              />

              <Input
                variant="outlined"
                label="Outlined Input"
                placeholder="Enter your password"
                type="password"
                endIcon={<EyeIcon />}
              />

              <Input
                variant="cosmic"
                label="Cosmic Input"
                placeholder="Enter game ID"
                startIcon={<GameIcon />}
                endIcon={<SearchIcon />}
                helperText="Ultimate cosmic styling"
              />
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-300">Advanced Fields</h3>
              
              <Select
                variant="cosmic"
                label="Select Game"
                placeholder="Choose a game..."
                options={selectOptions}
                helperText="Select from available games"
              />

              <Textarea
                variant="cosmic"
                label="Game Description"
                placeholder="Describe your gaming experience..."
                rows={4}
                helperText="Share your thoughts about the game"
              />

              <Input
                variant="outlined"
                label="Error State"
                placeholder="Invalid input"
                error
                helperText="This field has an error"
              />

              <Input
                variant="filled"
                label="Disabled State"
                placeholder="Disabled field"
                disabled
                helperText="This field is disabled"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-center gap-4 pt-6 border-t border-gray-700/50">
            <Button variant="outline" size="lg">Cancel</Button>
            <Button variant="primary" size="lg">Submit Form</Button>
          </div>
        </div>
      </Card>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>Built with cosmic energy and stellar design ✨</p>
        </div>
      </Stack>
    </Container>
  );
}

// Simple icon components for demonstration
const StarIcon = () => (
  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const ArrowIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
  </svg>
);

const MailIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const EyeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const GameIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a1 1 0 01-1-1V9a1 1 0 011-1h1a2 2 0 100-4H4a1 1 0 01-1-1V5a1 1 0 011-1h3a1 1 0 001-1V4z" />
  </svg>
);

const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);