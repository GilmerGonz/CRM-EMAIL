/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { OutreachProvider, useOutreach } from './store/OutreachContext';
import { CampaignsView } from './views/CampaignsView';
import { CrmView } from './views/CrmView';
import { DashboardView } from './views/DashboardView';
import { DeliverabilityView } from './views/DeliverabilityView';
import { InboxView } from './views/InboxView';
import { IntegrationsView } from './views/IntegrationsView';
import { LeadsView } from './views/LeadsView';
import { NichesView } from './views/NichesView';
import {
  AnalyticsView,
  SequencesView,
  SettingsView,
  TemplatesView,
} from './views/SecondaryViews';
import { ServicesView } from './views/ServicesView';
import { LoginView } from './views/LoginView';

const WorkspaceShell: React.FC = () => {
  const { activeRoute, state, setActiveRoute } = useOutreach();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openMobile = () => setMobileMenuOpen(true);

  const renderActiveView = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView onOpenMobileMenu={openMobile} />;
      case 'leads':
        return <LeadsView onOpenMobileMenu={openMobile} />;
      case 'niches':
        return <NichesView onOpenMobileMenu={openMobile} />;
      case 'campaigns':
        return <CampaignsView onOpenMobileMenu={openMobile} />;
      case 'inbox':
        return <InboxView onOpenMobileMenu={openMobile} />;
      case 'services':
        return <ServicesView onOpenMobileMenu={openMobile} />;
      case 'sequences':
        return <SequencesView onOpenMobileMenu={openMobile} />;
      case 'templates':
        return <TemplatesView onOpenMobileMenu={openMobile} />;
      case 'crm':
        return <CrmView onOpenMobileMenu={openMobile} />;
      case 'analytics':
        return <AnalyticsView onOpenMobileMenu={openMobile} />;
      case 'deliverability':
        return <DeliverabilityView onOpenMobileMenu={openMobile} />;
      case 'mailboxes':
        return <IntegrationsView onOpenMobileMenu={openMobile} focusSection="mailboxes" />;
      case 'integrations':
        return <IntegrationsView onOpenMobileMenu={openMobile} focusSection="integrations" />;
      case 'settings':
        return <SettingsView onOpenMobileMenu={openMobile} />;
      default:
        return <DashboardView onOpenMobileMenu={openMobile} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      {renderActiveView()}
      <ToastContainer />
    </div>
  );
};

// Auth wrapper component
const AuthenticatedApp: React.FC = () => {
  const { state, setActiveRoute } = useOutreach();
  const [user, setUser] = useState<{ id: string; email: string; name: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
        }
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData: { id: string; email: string; name: string; role: string }) => {
    setUser(userData);
    setActiveRoute('dashboard');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore
    }
    setUser(null);
    setActiveRoute('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-body text-body-md text-on-surface-muted">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={handleLogin} />;
  }

  return (
    <OutreachProvider>
      <WorkspaceShell />
    </OutreachProvider>
  );
};

export default function App() {
  return <AuthenticatedApp />;
}