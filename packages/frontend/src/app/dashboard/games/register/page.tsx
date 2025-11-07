'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input, Select, Textarea } from '@/components/ui/Form';

interface GameRegistrationForm {
  name: string;
  description: string;
  genre: string;
  platform: string[];
  website: string;
  contractAddress: string;
  assetSchemas: string[];
  socialLinks: {
    twitter?: string;
    discord?: string;
    github?: string;
  };
  metadata: {
    logo?: string;
    banner?: string;
    screenshots?: string[];
  };
}

type RegistrationStep = 'basic' | 'technical' | 'assets' | 'review' | 'success';

const GENRE_OPTIONS = [
  { value: 'action', label: 'Action' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'rpg', label: 'RPG' },
  { value: 'strategy', label: 'Strategy' },
  { value: 'simulation', label: 'Simulation' },
  { value: 'puzzle', label: 'Puzzle' },
  { value: 'mmo', label: 'MMO' },
  { value: 'casual', label: 'Casual' },
];

const PLATFORM_OPTIONS = [
  { value: 'web', label: 'Web Browser' },
  { value: 'windows', label: 'Windows' },
  { value: 'macos', label: 'macOS' },
  { value: 'linux', label: 'Linux' },
  { value: 'ios', label: 'iOS' },
  { value: 'android', label: 'Android' },
  { value: 'console', label: 'Console' },
];

/**
 * Game Registration Workflow
 * Multi-step form with validation and success states
 */
export default function GameRegistrationPage() {
  const [currentStep, setCurrentStep] = useState<RegistrationStep>('basic');
  const [formData, setFormData] = useState<GameRegistrationForm>({
    name: '',
    description: '',
    genre: '',
    platform: [],
    website: '',
    contractAddress: '',
    assetSchemas: [],
    socialLinks: {},
    metadata: {},
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const { [field]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const updateNestedFormData = (parent: string, field: string, value: any) => {
    setFormData(prev => {
      const parentData = prev[parent as keyof GameRegistrationForm] as Record<string, any> || {};
      return {
        ...prev,
        [parent]: {
          ...parentData,
          [field]: value
        }
      };
    });
  };

  const validateStep = (step: RegistrationStep): boolean => {
    const newErrors: Record<string, string> = {};

    switch (step) {
      case 'basic':
        if (!formData.name.trim()) newErrors.name = 'Game name is required';
        if (formData.name.length > 100) newErrors.name = 'Game name must be under 100 characters';
        if (!formData.description.trim()) newErrors.description = 'Description is required';
        if (formData.description.length < 50) newErrors.description = 'Description must be at least 50 characters';
        if (!formData.genre) newErrors.genre = 'Genre is required';
        if (formData.platform.length === 0) newErrors.platform = 'At least one platform is required';
        if (!formData.website.trim()) newErrors.website = 'Website URL is required';
        if (!isValidUrl(formData.website)) newErrors.website = 'Please enter a valid URL';
        break;

      case 'technical':
        if (!formData.contractAddress.trim()) newErrors.contractAddress = 'Contract address is required';
        if (!isValidContractAddress(formData.contractAddress)) {
          newErrors.contractAddress = 'Please enter a valid contract address';
        }
        break;

      case 'assets':
        if (formData.assetSchemas.length === 0) {
          newErrors.assetSchemas = 'At least one asset schema is required';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const isValidContractAddress = (address: string): boolean => {
    return /^[a-zA-Z0-9]{20,}$/.test(address);
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;

    const steps: RegistrationStep[] = ['basic', 'technical', 'assets', 'review'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  };

  const handlePrevious = () => {
    const steps: RegistrationStep[] = ['basic', 'technical', 'assets', 'review'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep('review')) return;

    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock success
      setCurrentStep('success');
    } catch (error) {
      setErrors({ submit: 'Failed to register game. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex justify-center mb-8">
      <div className="flex items-center space-x-4">
        {[
          { step: 'basic', label: 'Basic Info', number: 1 },
          { step: 'technical', label: 'Technical', number: 2 },
          { step: 'assets', label: 'Assets', number: 3 },
          { step: 'review', label: 'Review', number: 4 },
        ].map(({ step, label, number }) => {
          const steps: RegistrationStep[] = ['basic', 'technical', 'assets', 'review'];
          const currentIndex = steps.indexOf(currentStep);
          const stepIndex = steps.indexOf(step as RegistrationStep);
          const isCompleted = stepIndex < currentIndex;
          const isCurrent = step === currentStep;

          return (
            <React.Fragment key={step}>
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    isCompleted
                      ? 'bg-green-500 text-white'
                      : isCurrent
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-600 text-gray-400'
                  }`}
                >
                  {isCompleted ? '✓' : number}
                </div>
                <span className={`text-sm mt-2 ${isCurrent ? 'text-white' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
              {number < 4 && (
                <div
                  className={`w-16 h-0.5 transition-all duration-300 ${
                    isCompleted ? 'bg-green-500' : 'bg-gray-600'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );

  if (currentStep === 'success') {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          <Card variant="cosmic" size="lg" glowing className="text-center max-w-2xl">
            <Stack direction="vertical" spacing="xl" align="center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="text-6xl text-green-400"
              >
                ✨
              </motion.div>
              
              <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                Game Registered Successfully!
              </h1>
              
              <p className="text-lg text-gray-300">
                Welcome to the Project Chimera ecosystem! Your game "{formData.name}" has been successfully registered.
              </p>
              
              <div className="bg-gray-800/50 p-6 rounded-lg border border-gray-600/30 w-full text-left">
                <h3 className="text-lg font-semibold mb-4 text-white">Next Steps:</h3>
                <ul className="space-y-2 text-gray-300">
                  <li className="flex items-center">
                    <span className="text-blue-400 mr-2">1.</span>
                    Integrate the Chimera SDK into your game
                  </li>
                  <li className="flex items-center">
                    <span className="text-blue-400 mr-2">2.</span>
                    Configure your asset schemas
                  </li>
                  <li className="flex items-center">
                    <span className="text-blue-400 mr-2">3.</span>
                    Test achievement minting in sandbox mode
                  </li>
                  <li className="flex items-center">
                    <span className="text-blue-400 mr-2">4.</span>
                    Launch your Web3 gaming integration
                  </li>
                </ul>
              </div>
              
              <Grid cols={{ xs: 1, md: 2 }} gap="md" className="w-full">
                <Button variant="primary" onClick={() => window.location.href = '/dashboard'}>
                  Return to Dashboard
                </Button>
                <Button variant="outline" onClick={() => window.location.href = '/docs/integration'}>
                  View Integration Guide
                </Button>
              </Grid>
            </Stack>
          </Card>
        </motion.div>
      </Container>
    );
  }

  return (
    <Container size="xl" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="xl">
        {/* Header */}
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            Register Your Game
          </h1>
          <p className="text-lg text-gray-400">
            Join the Project Chimera ecosystem and enable cross-game achievements
          </p>
        </motion.div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Form Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStep === 'basic' && (
              <Card variant="cosmic" size="lg" glowing>
                <Stack direction="vertical" spacing="lg">
                  <h2 className="text-2xl font-semibold">Basic Information</h2>
                  
                  <Grid cols={{ xs: 1, md: 2 }} gap="lg">
                    <Input
                      id="game-name"
                      label="Game Name *"
                      value={formData.name}
                      onChange={(e) => updateFormData('name', e.target.value)}
                      error={!!errors.name}
                      helperText={errors.name}
                      placeholder="Enter your game name"
                    />
                    
                    <Select
                      id="genre"
                      label="Genre *"
                      value={formData.genre}
                      onChange={(e) => updateFormData('genre', e.target.value)}
                      options={GENRE_OPTIONS}
                      error={!!errors.genre}
                      helperText={errors.genre}
                      placeholder="Select genre"
                    />
                  </Grid>
                  
                  <Textarea
                    id="description"
                    label="Description *"
                    value={formData.description}
                    onChange={(e) => updateFormData('description', e.target.value)}
                    error={!!errors.description}
                    helperText={errors.description}
                    placeholder="Describe your game (minimum 50 characters)"
                    rows={4}
                  />
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Platforms * {errors.platform && <span className="text-red-400">({errors.platform})</span>}
                    </label>
                    <Grid cols={{ xs: 2, md: 4 }} gap="sm">
                      {PLATFORM_OPTIONS.map(platform => (
                        <label key={platform.value} className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.platform.includes(platform.value)}
                            onChange={(e) => {
                              const newPlatforms = e.target.checked
                                ? [...formData.platform, platform.value]
                                : formData.platform.filter(p => p !== platform.value);
                              updateFormData('platform', newPlatforms);
                            }}
                            className="rounded border-gray-600 text-blue-500 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-300">{platform.label}</span>
                        </label>
                      ))}
                    </Grid>
                  </div>
                  
                  <Input
                    id="website"
                    label="Website URL *"
                    value={formData.website}
                    onChange={(e) => updateFormData('website', e.target.value)}
                    error={!!errors.website}
                    helperText={errors.website}
                    placeholder="https://yourgame.com"
                  />
                  
                  <Grid cols={{ xs: 1, md: 3 }} gap="md">
                    <Input
                      id="twitter"
                      label="Twitter (Optional)"
                      value={formData.socialLinks.twitter || ''}
                      onChange={(e) => updateNestedFormData('socialLinks', 'twitter', e.target.value)}
                      placeholder="@yourgame"
                    />
                    
                    <Input
                      id="discord"
                      label="Discord (Optional)"
                      value={formData.socialLinks.discord || ''}
                      onChange={(e) => updateNestedFormData('socialLinks', 'discord', e.target.value)}
                      placeholder="discord.gg/yourgame"
                    />
                    
                    <Input
                      id="github"
                      label="GitHub (Optional)"
                      value={formData.socialLinks.github || ''}
                      onChange={(e) => updateNestedFormData('socialLinks', 'github', e.target.value)}
                      placeholder="github.com/yourgame"
                    />
                  </Grid>
                </Stack>
              </Card>
            )}

            {currentStep === 'technical' && (
              <Card variant="cosmic" size="lg" glowing>
                <Stack direction="vertical" spacing="lg">
                  <h2 className="text-2xl font-semibold">Technical Configuration</h2>
                  
                  <div className="bg-blue-900/20 border border-blue-600/30 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-blue-300 mb-2">Smart Contract Integration</h3>
                    <p className="text-sm text-gray-300">
                      Your game's smart contract will handle the minting and management of achievement NFTs. 
                      Make sure your contract is deployed and verified.
                    </p>
                  </div>
                  
                  <Input
                    id="contract-address"
                    label="Smart Contract Address *"
                    value={formData.contractAddress}
                    onChange={(e) => updateFormData('contractAddress', e.target.value)}
                    error={!!errors.contractAddress}
                    helperText={errors.contractAddress || "The deployed contract address for your game's achievement system"}
                    placeholder="cosmos1abc123..."
                  />
                  
                  <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Contract Requirements</h3>
                    <ul className="space-y-2 text-sm text-gray-300">
                      <li className="flex items-center">
                        <span className="text-green-400 mr-2">✓</span>
                        Implements CW721 (NFT) standard
                      </li>
                      <li className="flex items-center">
                        <span className="text-green-400 mr-2">✓</span>
                        Supports Chimera achievement metadata
                      </li>
                      <li className="flex items-center">
                        <span className="text-green-400 mr-2">✓</span>
                        Has proper access controls for minting
                      </li>
                      <li className="flex items-center">
                        <span className="text-green-400 mr-2">✓</span>
                        Deployed on supported network
                      </li>
                    </ul>
                  </div>
                </Stack>
              </Card>
            )}

            {currentStep === 'assets' && (
              <Card variant="cosmic" size="lg" glowing>
                <Stack direction="vertical" spacing="lg">
                  <h2 className="text-2xl font-semibold">Asset Schema Configuration</h2>
                  
                  <div className="bg-purple-900/20 border border-purple-600/30 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-purple-300 mb-2">Achievement Types</h3>
                    <p className="text-sm text-gray-300">
                      Define the types of achievements your game will mint. These schemas determine the 
                      structure and metadata of your achievement NFTs.
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Select Asset Schemas * {errors.assetSchemas && <span className="text-red-400">({errors.assetSchemas})</span>}
                    </label>
                    
                    <Grid cols={{ xs: 1, md: 2 }} gap="md">
                      {[
                        { id: 'level_achievement', name: 'Level Achievement', description: 'Player progression milestones' },
                        { id: 'boss_defeat', name: 'Boss Defeat', description: 'Major boss encounters' },
                        { id: 'collection', name: 'Collection', description: 'Item collection achievements' },
                        { id: 'pvp_victory', name: 'PvP Victory', description: 'Player vs Player wins' },
                        { id: 'exploration', name: 'Exploration', description: 'World discovery achievements' },
                        { id: 'crafting', name: 'Crafting', description: 'Item creation milestones' },
                      ].map(schema => (
                        <label
                          key={schema.id}
                          className={`flex items-start space-x-3 p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                            formData.assetSchemas.includes(schema.id)
                              ? 'border-blue-500 bg-blue-900/20'
                              : 'border-gray-600 bg-gray-800/30 hover:border-gray-500'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={formData.assetSchemas.includes(schema.id)}
                            onChange={(e) => {
                              const newSchemas = e.target.checked
                                ? [...formData.assetSchemas, schema.id]
                                : formData.assetSchemas.filter(s => s !== schema.id);
                              updateFormData('assetSchemas', newSchemas);
                            }}
                            className="mt-1 rounded border-gray-600 text-blue-500 focus:ring-blue-500"
                          />
                          <div className="flex-1">
                            <div className="font-medium text-white">{schema.name}</div>
                            <div className="text-sm text-gray-400">{schema.description}</div>
                          </div>
                        </label>
                      ))}
                    </Grid>
                  </div>
                  
                  <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-yellow-300 mb-2">Custom Schemas</h3>
                    <p className="text-sm text-gray-300 mb-3">
                      Need custom achievement types? You can create additional schemas after registration.
                    </p>
                    <Button variant="outline" size="sm">
                      Learn About Custom Schemas
                    </Button>
                  </div>
                </Stack>
              </Card>
            )}

            {currentStep === 'review' && (
              <Card variant="cosmic" size="lg" glowing>
                <Stack direction="vertical" spacing="lg">
                  <h2 className="text-2xl font-semibold">Review & Submit</h2>
                  
                  <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Game Information</h3>
                    <Grid cols={{ xs: 1, md: 2 }} gap="md" className="text-sm">
                      <div>
                        <span className="text-gray-400">Name:</span>
                        <div className="text-white font-medium">{formData.name}</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Genre:</span>
                        <div className="text-white font-medium capitalize">{formData.genre}</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Platforms:</span>
                        <div className="text-white font-medium">
                          {formData.platform.map(p => PLATFORM_OPTIONS.find(opt => opt.value === p)?.label).join(', ')}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-400">Website:</span>
                        <div className="text-white font-medium">{formData.website}</div>
                      </div>
                      <div className="md:col-span-2">
                        <span className="text-gray-400">Description:</span>
                        <div className="text-white font-medium">{formData.description}</div>
                      </div>
                    </Grid>
                  </div>
                  
                  <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Technical Configuration</h3>
                    <div className="text-sm">
                      <span className="text-gray-400">Contract Address:</span>
                      <div className="text-white font-medium font-mono">{formData.contractAddress}</div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-white mb-4">Asset Schemas ({formData.assetSchemas.length})</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      {formData.assetSchemas.map(schemaId => (
                        <div key={schemaId} className="text-white font-medium capitalize">
                          {schemaId.replace('_', ' ')}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {errors.submit && (
                    <div className="bg-red-900/20 border border-red-600/30 rounded-lg p-4">
                      <p className="text-red-400">{errors.submit}</p>
                    </div>
                  )}
                </Stack>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        {(currentStep as string) !== 'success' && (
          <Card variant="outlined" size="md">
            <Stack direction="horizontal" justify="between" align="center">
              <Button
                variant="ghost"
                onClick={handlePrevious}
                disabled={currentStep === 'basic'}
              >
                ← Previous
              </Button>
              
              <div className="text-sm text-gray-400">
                Step {['basic', 'technical', 'assets', 'review'].indexOf(currentStep) + 1} of 4
              </div>
              
              {currentStep === 'review' ? (
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="min-w-[120px]"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Registering...
                    </div>
                  ) : (
                    'Submit Registration'
                  )}
                </Button>
              ) : (
                <Button variant="primary" onClick={handleNext}>
                  Next →
                </Button>
              )}
            </Stack>
          </Card>
        )}
      </Stack>
    </Container>
  );
}