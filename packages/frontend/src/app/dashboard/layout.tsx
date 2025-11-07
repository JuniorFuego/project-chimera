import React from 'react';
import { AuthProvider } from '@/components/auth/DeveloperAuth';
import { DashboardNavigation } from '@/components/dashboard/DashboardNavigation';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <DashboardNavigation>
        {children}
      </DashboardNavigation>
    </AuthProvider>
  );
}