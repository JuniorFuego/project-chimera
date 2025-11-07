'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { useAuth, DeveloperLogin } from '@/components/auth/DeveloperAuth';

/**
 * Developer Dashboard - Main analytics and overview page
 * 
 * Features:
 * - Game integration overview
 * - Analytics dashboard with key metrics
 * - Quick action buttons for common tasks
 * - Real-time stats and charts
 */
export default function DeveloperDashboard() {
  const { developer, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);

  // Show login if not authenticated
  if (authLoading) {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
      </Container>
    );
  }

  if (!developer) {
    return <DeveloperLogin />;
  }

  // Mock dashboard data (replace with actual API calls)
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setDashboardData({
        totalGames: 3,
        totalAssetSchemas: 8,
        totalPlayers: 1247,
        totalAchievements: 5632,
        recentActivities: [
          {
            id: 1,
            type: 'game_registered',
            message: 'New game "Stellar Conquest" registered',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          },
          {
            id: 2,
            type: 'schema_created',
            message: 'Asset schema "Weapon NFT" created',
            timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
          },
          {
            id: 3,
            type: 'player_milestone',
            message: '1000+ players reached',
            timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        ],
        gameStats: [
          {
            gameId: 'stellar-conquest',
            name: 'Stellar Conquest',
            players: 523,
            achievements: 2341,
            status: 'active',
            lastActivity: new Date(Date.now() - 30 * 60 * 1000),
          },
          {
            gameId: 'nebula-raiders',
            name: 'Nebula Raiders',
            players: 412,
            achievements: 1876,
            status: 'active',
            lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000),
          },
          {
            gameId: 'cosmic-forge',
            name: 'Cosmic Forge',
            players: 312,
            achievements: 1415,
            status: 'maintenance',
            lastActivity: new Date(Date.now() - 6 * 60 * 60 * 1000),
          },
        ]
      });
      
      setLoading(false);
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="w-16 h-16 mx-auto border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
          <h2 className="text-xl font-semibold text-gray-300">Loading Dashboard...</h2>
          <p className="text-gray-500">Fetching your latest analytics</p>
        </motion.div>
      </Container>
    );
  }

  return (
    <Container size="full" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="xl">
        {/* Dashboard Header */}
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            Developer Dashboard
          </h1>
          <p className="text-lg text-gray-400">
            Manage your Web3 gaming integrations with Project Chimera
          </p>
        </motion.div>

        {/* Key Metrics Overview */}
        <Grid cols={{ xs: 2, md: 4 }} gap="md" animated>
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-3xl font-bold text-blue-400">{dashboardData?.totalGames}</div>
              <div className="text-sm text-gray-400">Registered Games</div>
              <div className="text-xs text-green-400">+1 this month</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-3xl font-bold text-purple-400">{dashboardData?.totalAssetSchemas}</div>
              <div className="text-sm text-gray-400">Asset Schemas</div>
              <div className="text-xs text-green-400">+2 this week</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-3xl font-bold text-yellow-400">{dashboardData?.totalPlayers?.toLocaleString()}</div>
              <div className="text-sm text-gray-400">Total Players</div>
              <div className="text-xs text-green-400">+47 today</div>
            </Stack>
          </Card>
          
          <Card variant="cosmic" size="sm" glowing>
            <Stack direction="vertical" align="center" spacing="sm">
              <div className="text-3xl font-bold text-green-400">{dashboardData?.totalAchievements?.toLocaleString()}</div>
              <div className="text-sm text-gray-400">Achievements</div>
              <div className="text-xs text-green-400">+123 today</div>
            </Stack>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Card variant="outlined" size="lg">
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold text-center">Quick Actions</h2>
            <Grid cols={{ xs: 1, md: 3 }} gap="md">
              <Button 
                variant="primary" 
                size="lg" 
                className="h-24 flex flex-col"
                onClick={() => window.location.href = '/dashboard/games/register'}
              >
                <span className="text-2xl mb-2">🎮</span>
                <span>Register New Game</span>
              </Button>
              
              <Button 
                variant="secondary" 
                size="lg" 
                className="h-24 flex flex-col"
                onClick={() => window.location.href = '/dashboard/schemas'}
              >
                <span className="text-2xl mb-2">⚙️</span>
                <span>Manage Asset Schemas</span>
              </Button>
              
              <Button 
                variant="outline" 
                size="lg" 
                className="h-24 flex flex-col"
                onClick={() => window.location.href = '/dashboard/analytics'}
              >
                <span className="text-2xl mb-2">📊</span>
                <span>View Analytics</span>
              </Button>
            </Grid>
          </Stack>
        </Card>

        {/* Game Integration Overview */}
        <Grid cols={{ xs: 1, lg: 2 }} gap="lg">
          {/* Active Games */}
          <Card variant="cosmic" size="lg" glowing>
            <Stack direction="vertical" spacing="lg">
              <h2 className="text-2xl font-semibold">Your Games</h2>
              <Stack direction="vertical" spacing="md">
                {dashboardData?.gameStats?.map((game: any) => (
                  <div key={game.gameId} className="p-4 bg-gray-800/50 rounded-lg border border-gray-600/30">
                    <Stack direction="horizontal" justify="between" align="center">
                      <div>
                        <h3 className="font-semibold text-white">{game.name}</h3>
                        <p className="text-sm text-gray-400">
                          {game.players} players • {game.achievements} achievements
                        </p>
                        <p className="text-xs text-gray-500">
                          Last activity: {game.lastActivity.toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className={`px-2 py-1 rounded text-xs font-medium ${
                          game.status === 'active' 
                            ? 'bg-green-500/20 text-green-400 border border-green-600/30'
                            : 'bg-yellow-500/20 text-yellow-400 border border-yellow-600/30'
                        }`}>
                          {game.status}
                        </div>
                      </div>
                    </Stack>
                  </div>
                ))}
              </Stack>
              <Button variant="outline" className="w-full">
                View All Games
              </Button>
            </Stack>
          </Card>

          {/* Recent Activities */}
          <Card variant="cosmic" size="lg" glowing>
            <Stack direction="vertical" spacing="lg">
              <h2 className="text-2xl font-semibold">Recent Activities</h2>
              <Stack direction="vertical" spacing="md">
                {dashboardData?.recentActivities?.map((activity: any) => (
                  <div key={activity.id} className="p-4 bg-gray-800/50 rounded-lg border border-gray-600/30">
                    <div className="flex items-start space-x-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        activity.type === 'game_registered' ? 'bg-blue-400' :
                        activity.type === 'schema_created' ? 'bg-purple-400' :
                        'bg-green-400'
                      }`} />
                      <div className="flex-1">
                        <p className="text-white text-sm">{activity.message}</p>
                        <p className="text-gray-500 text-xs mt-1">
                          {activity.timestamp.toLocaleTimeString()} • {activity.timestamp.toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </Stack>
              <Button variant="outline" className="w-full">
                View All Activities
              </Button>
            </Stack>
          </Card>
        </Grid>

        {/* Integration Status */}
        <Card variant="outlined" size="lg">
          <Stack direction="vertical" spacing="lg">
            <h2 className="text-2xl font-semibold text-center">Integration Health</h2>
            <Grid cols={{ xs: 1, md: 3 }} gap="md">
              <div className="text-center space-y-2">
                <div className="text-4xl text-green-400">●</div>
                <div className="text-white font-medium">Blockchain Connection</div>
                <div className="text-green-400 text-sm">Healthy</div>
              </div>
              
              <div className="text-center space-y-2">
                <div className="text-4xl text-green-400">●</div>
                <div className="text-white font-medium">GraphQL API</div>
                <div className="text-green-400 text-sm">Operational</div>
              </div>
              
              <div className="text-center space-y-2">
                <div className="text-4xl text-yellow-400">●</div>
                <div className="text-white font-medium">IBC Bridge</div>
                <div className="text-yellow-400 text-sm">Syncing</div>
              </div>
            </Grid>
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}