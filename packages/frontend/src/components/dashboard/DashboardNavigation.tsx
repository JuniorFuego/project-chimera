'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui';
import { useAuth } from '@/components/auth/DeveloperAuth';

interface DashboardNavigationProps {
  children: React.ReactNode;
}

/**
 * Dashboard Navigation Wrapper
 * Provides consistent navigation and user context across dashboard pages
 */
export function DashboardNavigation({ children }: DashboardNavigationProps) {
  const pathname = usePathname();
  const { developer, logout } = useAuth();

  if (!developer) {
    return <>{children}</>;
  }

  const navItems = [
    { href: '/dashboard', label: 'Overview', icon: '🏠' },
    { href: '/dashboard/games/register', label: 'Register Game', icon: '🎮' },
    { href: '/dashboard/schemas', label: 'Asset Schemas', icon: '⚙️' },
    { href: '/docs', label: 'Documentation', icon: '📚' },
  ];

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900/20 to-purple-900/20">
      {/* Navigation Header */}
      <motion.nav 
        className="bg-gray-900/80 backdrop-blur-sm border-b border-gray-700/30 sticky top-0 z-50"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Navigation */}
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-2">
                <div className="text-2xl">⭐</div>
                <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  Project Chimera
                </span>
              </div>
              
              <div className="hidden md:flex space-x-1">
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                      isActive(item.href)
                        ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                        : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              <div className="hidden sm:block text-right">
                <div className="text-sm font-medium text-white">{developer.displayName}</div>
                <div className="text-xs text-gray-400">{developer.tier.toUpperCase()}</div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => window.location.href = '/dashboard/profile'}
                  className="hidden sm:inline-flex"
                >
                  Profile
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={logout}
                  className="text-red-400 hover:text-red-300"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </div>
        
        {/* Mobile Navigation */}
        <div className="md:hidden border-t border-gray-700/30">
          <div className="px-4 py-2 space-y-1">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                  isActive(item.href)
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                    : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </div>
      </motion.nav>

      {/* Page Content */}
      <main className="relative">
        {children}
      </main>

      {/* Quick Actions Floating Button (Mobile) */}
      <div className="fixed bottom-6 right-6 md:hidden">
        <Button 
          variant="primary" 
          className="w-14 h-14 rounded-full shadow-lg"
          onClick={() => {
            // Toggle quick actions menu
            const menu = document.getElementById('quick-actions-menu');
            if (menu) {
              menu.classList.toggle('hidden');
            }
          }}
        >
          ⚡
        </Button>
        
        <div id="quick-actions-menu" className="hidden absolute bottom-16 right-0 bg-gray-800 rounded-lg shadow-xl border border-gray-600/30 p-2 space-y-2 w-48">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start"
            onClick={() => window.location.href = '/dashboard/games/register'}
          >
            🎮 Register Game
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start"
            onClick={() => window.location.href = '/dashboard/schemas'}
          >
            ⚙️ Create Schema
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start"
            onClick={() => window.location.href = '/docs'}
          >
            📚 View Docs
          </Button>
        </div>
      </div>
    </div>
  );
}