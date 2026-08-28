import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useProcure } from '../../context/ProcureContext';
import { GovTopBar } from './GovTopBar';
import { Header } from './Header';
import { GovFooter } from './GovFooter';
import { FloatingAssistantButton } from '../assistant/FloatingAssistantButton';
import { AssistantPanel } from '../assistant/AssistantPanel';

export const AppShell: React.FC = () => {
  const { isAuthenticated } = useProcure();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg overflow-x-hidden font-sans relative">
      {/* Official Government of India Top Utility Bar */}
      <GovTopBar />

      {/* Main Header with Integrated Horizontal Navigation Bar */}
      <Header />

      {/* Primary Scrollable Application Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <Outlet />
        </div>
      </main>

      {/* Official NIC / GeM Footer */}
      <GovFooter />

      {/* Global Floating AI Assistant FAB & Sliding Panel */}
      <FloatingAssistantButton />
      <AssistantPanel />
    </div>
  );
};
