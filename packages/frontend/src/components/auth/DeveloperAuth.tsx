'use client';

import React, { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input } from '@/components/ui/Form';

interface DeveloperProfile {
  id: string;
  walletAddress: string;
  email: string;
  displayName: string;
  organizationName?: string;
  apiKey: string;
  permissions: string[];
  tier: 'free' | 'developer' | 'enterprise';
  createdAt: Date;
  lastActive: Date;
  gamesRegistered: number;
  schemasCreated: number;
}

interface AuthContextType {
  developer: DeveloperProfile | null;
  loading: boolean;
  login: (walletAddress: string, signature: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<DeveloperProfile>) => Promise<void>;
  regenerateApiKey: () => Promise<string>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [developer, setDeveloper] = useState<DeveloperProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const checkSession = async () => {
      try {
        const stored = localStorage.getItem('chimera_dev_session');
        if (stored) {
          const session = JSON.parse(stored);
          if (session.expires > Date.now()) {
            // Mock session validation
            await new Promise(resolve => setTimeout(resolve, 500));
            setDeveloper(session.developer);
          } else {
            localStorage.removeItem('chimera_dev_session');
          }
        }
      } catch (error) {
        console.error('Session check failed:', error);
        localStorage.removeItem('chimera_dev_session');
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const login = async (walletAddress: string, signature: string) => {
    setLoading(true);
    try {
      // Mock authentication process
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Mock developer profile
      const mockDeveloper: DeveloperProfile = {
        id: 'dev_' + Date.now(),
        walletAddress,
        email: 'developer@example.com',
        displayName: 'Cosmic Developer',
        organizationName: 'Stellar Studios',
        apiKey: 'sk_' + Math.random().toString(36).substring(2, 15),
        permissions: ['game:register', 'schema:create', 'analytics:read'],
        tier: 'developer',
        createdAt: new Date('2024-01-01'),
        lastActive: new Date(),
        gamesRegistered: 2,
        schemasCreated: 5
      };

      setDeveloper(mockDeveloper);
      
      // Store session
      const session = {
        developer: mockDeveloper,
        expires: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
      };
      localStorage.setItem('chimera_dev_session', JSON.stringify(session));
    } catch (error) {
      throw new Error('Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setDeveloper(null);
    localStorage.removeItem('chimera_dev_session');
  };

  const updateProfile = async (updates: Partial<DeveloperProfile>) => {
    if (!developer) return;
    
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const updatedDeveloper = { ...developer, ...updates };
      setDeveloper(updatedDeveloper);
      
      // Update stored session
      const stored = localStorage.getItem('chimera_dev_session');
      if (stored) {
        const session = JSON.parse(stored);
        session.developer = updatedDeveloper;
        localStorage.setItem('chimera_dev_session', JSON.stringify(session));
      }
    } catch (error) {
      throw new Error('Profile update failed');
    } finally {
      setLoading(false);
    }
  };

  const regenerateApiKey = async (): Promise<string> => {
    if (!developer) throw new Error('Not authenticated');
    
    const newApiKey = 'sk_' + Math.random().toString(36).substring(2, 15);
    await updateProfile({ apiKey: newApiKey });
    return newApiKey;
  };

  return (
    <AuthContext.Provider 
      value={{ 
        developer, 
        loading, 
        login, 
        logout, 
        updateProfile, 
        regenerateApiKey 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Login Component
 */
interface LoginProps {
  onSuccess?: () => void;
}

export function DeveloperLogin({ onSuccess }: LoginProps) {
  const { login, loading } = useAuth();
  const [walletAddress, setWalletAddress] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'connect' | 'sign' | 'verify'>('connect');

  const handleConnect = async () => {
    if (!walletAddress.trim()) {
      setError('Please enter a wallet address');
      return;
    }

    if (!/^[a-zA-Z0-9]{20,}$/.test(walletAddress)) {
      setError('Please enter a valid wallet address');
      return;
    }

    setError('');
    setStep('sign');
  };

  const handleSign = async () => {
    setStep('verify');
    try {
      // Mock signature generation
      const mockSignature = 'signature_' + Math.random().toString(36);
      await login(walletAddress, mockSignature);
      onSuccess?.();
    } catch (err) {
      setError('Authentication failed. Please try again.');
      setStep('connect');
    }
  };

  return (
    <Container size="md" padding="lg" className="min-h-screen flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <Card variant="cosmic" size="lg" glowing>
          <Stack direction="vertical" spacing="lg" align="center">
            <div className="text-center">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                Developer Access
              </h1>
              <p className="text-gray-400">
                Connect your wallet to access the Project Chimera developer dashboard
              </p>
            </div>

            <AnimatePresence mode="wait">
              {step === 'connect' && (
                <motion.div
                  key="connect"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="w-full space-y-4"
                >
                  <Input
                    id="wallet-address"
                    label="Wallet Address"
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    placeholder="cosmos1abc123..."
                    error={!!error}
                    helperText={error}
                  />
                  
                  <Button 
                    variant="primary" 
                    className="w-full"
                    onClick={handleConnect}
                    disabled={loading}
                  >
                    Connect Wallet
                  </Button>
                  
                  <div className="text-center">
                    <Button variant="ghost" size="sm">
                      Don't have a wallet? Learn more
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 'sign' && (
                <motion.div
                  key="sign"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="w-full space-y-4 text-center"
                >
                  <div className="text-4xl mb-4">✍️</div>
                  <h3 className="text-xl font-semibold">Sign the Message</h3>
                  <p className="text-gray-400 text-sm">
                    Please sign the authentication message in your wallet to verify ownership.
                  </p>
                  
                  <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30 text-left">
                    <p className="text-xs text-gray-300 font-mono">
                      Project Chimera Developer Access
                      <br />Wallet: {walletAddress.slice(0, 20)}...
                      <br />Timestamp: {new Date().toISOString()}
                    </p>
                  </div>
                  
                  <Button 
                    variant="primary" 
                    className="w-full"
                    onClick={handleSign}
                    disabled={loading}
                  >
                    Sign Message
                  </Button>
                  
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setStep('connect')}
                  >
                    ← Back
                  </Button>
                </motion.div>
              )}

              {step === 'verify' && (
                <motion.div
                  key="verify"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="w-full space-y-4 text-center"
                >
                  <div className="text-4xl mb-4">🔐</div>
                  <h3 className="text-xl font-semibold">Verifying...</h3>
                  <p className="text-gray-400 text-sm">
                    Authenticating your credentials and setting up your developer session.
                  </p>
                  
                  <div className="w-12 h-12 mx-auto border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
                </motion.div>
              )}
            </AnimatePresence>

            {error && step !== 'verify' && (
              <div className="w-full bg-red-900/20 border border-red-600/30 rounded-lg p-4 text-center">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}
          </Stack>
        </Card>
      </motion.div>
    </Container>
  );
}

/**
 * Profile Management Component
 */
export function DeveloperProfile() {
  const { developer, updateProfile, regenerateApiKey, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    displayName: developer?.displayName || '',
    email: developer?.email || '',
    organizationName: developer?.organizationName || '',
  });
  const [showApiKey, setShowApiKey] = useState(false);

  if (!developer) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile(formData);
      setEditing(false);
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateApiKey = async () => {
    if (confirm('Are you sure? This will invalidate your current API key.')) {
      try {
        await regenerateApiKey();
        alert('API key regenerated successfully!');
      } catch (error) {
        alert('Failed to regenerate API key');
      }
    }
  };

  const copyApiKey = () => {
    navigator.clipboard.writeText(developer.apiKey);
    alert('API key copied to clipboard!');
  };

  return (
    <Container size="xl" padding="lg">
      <Stack direction="vertical" spacing="xl">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Developer Profile
            </h1>
            <p className="text-gray-400 mt-2">Manage your account and API access</p>
          </div>
          <Button variant="ghost" onClick={logout}>
            Sign Out
          </Button>
        </div>

        <Grid cols={{ xs: 1, lg: 3 }} gap="lg">
          {/* Profile Information */}
          <div className="lg:col-span-2">
            <Card variant="cosmic" size="lg" glowing>
              <Stack direction="vertical" spacing="lg">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-semibold">Profile Information</h2>
                  {!editing ? (
                    <Button variant="outline" onClick={() => setEditing(true)}>
                      Edit Profile
                    </Button>
                  ) : (
                    <Stack direction="horizontal" spacing="sm">
                      <Button 
                        variant="ghost" 
                        onClick={() => {
                          setEditing(false);
                          setFormData({
                            displayName: developer.displayName,
                            email: developer.email,
                            organizationName: developer.organizationName || '',
                          });
                        }}
                      >
                        Cancel
                      </Button>
                      <Button 
                        variant="primary" 
                        onClick={handleSave}
                        disabled={saving}
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </Button>
                    </Stack>
                  )}
                </div>

                <Grid cols={{ xs: 1, md: 2 }} gap="lg">
                  <Input
                    id="display-name"
                    label="Display Name"
                    value={editing ? formData.displayName : developer.displayName}
                    onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                    disabled={!editing}
                  />
                  
                  <Input
                    id="email"
                    label="Email"
                    type="email"
                    value={editing ? formData.email : developer.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    disabled={!editing}
                  />
                  
                  <Input
                    id="organization"
                    label="Organization"
                    value={editing ? formData.organizationName : (developer.organizationName || '')}
                    onChange={(e) => setFormData(prev => ({ ...prev, organizationName: e.target.value }))}
                    disabled={!editing}
                    placeholder="Optional"
                  />
                  
                  <Input
                    id="wallet"
                    label="Wallet Address"
                    value={developer.walletAddress}
                    disabled
                  />
                </Grid>
              </Stack>
            </Card>
          </div>

          {/* Account Stats */}
          <Stack direction="vertical" spacing="lg">
            <Card variant="cosmic" size="md" glowing>
              <Stack direction="vertical" spacing="md" align="center">
                <h3 className="text-lg font-semibold">Account Tier</h3>
                <div className={`px-4 py-2 rounded-lg font-medium ${
                  developer.tier === 'enterprise' ? 'bg-purple-500/20 text-purple-400' :
                  developer.tier === 'developer' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {developer.tier.toUpperCase()}
                </div>
                <Button variant="outline" size="sm">
                  Upgrade Plan
                </Button>
              </Stack>
            </Card>

            <Card variant="cosmic" size="md" glowing>
              <Stack direction="vertical" spacing="md">
                <h3 className="text-lg font-semibold text-center">Usage Stats</h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Games Registered</span>
                    <span className="font-medium">{developer.gamesRegistered}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Schemas Created</span>
                    <span className="font-medium">{developer.schemasCreated}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Member Since</span>
                    <span className="font-medium">{developer.createdAt.toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Last Active</span>
                    <span className="font-medium">{developer.lastActive.toLocaleDateString()}</span>
                  </div>
                </div>
              </Stack>
            </Card>
          </Stack>
        </Grid>

        {/* API Key Management */}
        <Card variant="cosmic" size="lg" glowing>
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold">API Access</h2>
            
            <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-4">
              <h3 className="text-yellow-300 font-medium mb-2">🔑 API Key</h3>
              <p className="text-sm text-gray-300 mb-4">
                Use this API key to authenticate requests to the Project Chimera API. Keep it secure and never share it publicly.
              </p>
              
              <div className="flex items-center space-x-2 mb-4">
                <div className="flex-1 bg-gray-800/50 p-3 rounded border border-gray-600/30 font-mono text-sm">
                  {showApiKey ? developer.apiKey : '••••••••••••••••••••••••••••••••'}
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? 'Hide' : 'Show'}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={copyApiKey}
                >
                  Copy
                </Button>
              </div>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRegenerateApiKey}
                className="text-red-400 border-red-600/30 hover:bg-red-900/20"
              >
                Regenerate API Key
              </Button>
            </div>

            <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-4">
              <h3 className="text-white font-medium mb-2">Permissions</h3>
              <div className="flex flex-wrap gap-2">
                {developer.permissions.map(permission => (
                  <span 
                    key={permission}
                    className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-600/30"
                  >
                    {permission}
                  </span>
                ))}
              </div>
            </div>
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}