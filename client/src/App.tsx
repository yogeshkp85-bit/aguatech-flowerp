import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Header } from './components/Header';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { InboundSandboxView } from './views/InboundSandboxView';
import { LeadsKanbanView } from './views/LeadsKanbanView';
import { MastersHubView } from './views/MastersHubView';
import { SalesOperationsView } from './views/SalesOperationsView';
import { ProductionView } from './views/ProductionView';
import { InventoryView } from './views/InventoryView';
import { WarrantyAmcView } from './views/WarrantyAmcView';
import { ReportsHubView } from './views/ReportsHubView';
import { WorkflowCanvasView } from './views/WorkflowCanvasView';
import { ProcurementView } from './views/ProcurementView';
import { QualityPdiView } from './views/QualityPdiView';
import { FinancialAccountingView } from './views/FinancialAccountingView';
import { WhatsAppAiView } from './views/WhatsAppAiView';
import { UserManagementView } from './views/UserManagementView';
import { ScheduleCalendarView } from './views/ScheduleCalendarView';
import { LoginModal } from './components/LoginModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Lead } from './types';

function AppContent() {
  const { currentUser, canAccessTab, getDefaultTabForRole } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('leads');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);

  // Strict Enterprise Route Guard: Redirect unauthorized users to their assigned primary department/role tab
  useEffect(() => {
    if (currentUser && !canAccessTab(activeTab)) {
      const defaultTab = (getDefaultTabForRole(currentUser.role) as ActiveTab) || 'leads';
      setActiveTab(defaultTab);
    }
  }, [currentUser, activeTab, canAccessTab, getDefaultTabForRole]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    indiamartLeads: 0,
    tradeindiaLeads: 0,
    emailsSent: 0,
    whatsAppSent: 0,
    responseRate: 100,
    activeWorkOrders: 0,
    machinesUnderWarranty: 0,
    amcsExpiring: 0,
    pipelineValue: 0
  });

  const [wsConnected, setWsConnected] = useState<boolean>(false);

  // Fetch initial stats
  useEffect(() => {
    fetchStats();

    // Setup WebSocket listener (supports localhost, unified cloud domain, and separate backend URL)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let wsHost = window.location.host;
    const metaEnv = (import.meta as any).env || {};
    let customApi = metaEnv.VITE_API_URL || metaEnv.VITE_BACKEND_URL;
    if (!customApi && typeof window !== 'undefined' && window.location.hostname.includes('pages.dev')) {
      customApi = 'https://aguatech-flowerp-production.up.railway.app';
    }
    if (customApi) {
      try {
        const normalized = customApi.startsWith('http://') || customApi.startsWith('https://') 
          ? customApi 
          : `https://${customApi}`;
        wsHost = new URL(normalized).host;
      } catch (e) {}
    } else if (window.location.port === '5173') {
      wsHost = `${window.location.hostname}:5000`;
    }
    const wsUrl = `${protocol}//${wsHost}`;
    
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'NEW_LEAD_INGESTED') {
            fetchStats();
          }
        } catch (e) {
          console.error(e);
        }
      };
    } catch (e) {
      console.error('WS Error:', e);
    }

    // Calm 20-second background polling fallback (WebSocket provides instant event-driven updates)
    const statsTimer = setInterval(fetchStats, 20000);

    return () => {
      clearInterval(statsTimer);
      if (ws) ws.close();
    };
  }, []);

  const [quoteLead, setQuoteLead] = useState<Lead | null>(null);

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/stats/dashboard');
      if (res.data) setStats(res.data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleGenerateQuoteFromLead = useCallback((lead: Lead) => {
    setQuoteLead(lead);
    setActiveTab('sales');
  }, []);

  const handleNavigateToUsers = useCallback(() => setActiveTab('users'), []);
  const handleOpenLoginModal = useCallback(() => setIsLoginModalOpen(true), []);
  const handleCloseLoginModal = useCallback(() => setIsLoginModalOpen(false), []);
  const handleClearQuoteLead = useCallback(() => setQuoteLead(null), []);

  return (
    <div className="h-screen w-screen bg-[#071326] text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Top Header */}
      <Header 
        stats={stats} 
        wsConnected={wsConnected} 
        onNavigateToUsers={handleNavigateToUsers} 
        onOpenLoginModal={handleOpenLoginModal}
      />

      {/* Enterprise Staff Login Modal */}
      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={handleCloseLoginModal} 
      />

      {/* Main Layout - Fixed Sidebar with Independent Content Scroll */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          leadCount={stats.totalLeads}
          amcDueCount={stats.amcsExpiring}
        />

        {/* Dynamic Content Views */}
        <main className="flex-1 overflow-y-auto min-h-0 bg-gradient-to-br from-[#071326] via-[#0a1c38] to-[#0e274f]">
          {activeTab === 'inbound' && currentUser?.role === 'ADMIN' && (
            <InboundSandboxView
              onLeadCreated={fetchStats}
              onNavigateToLeads={() => setActiveTab('leads')}
            />
          )}

          {activeTab === 'leads' && canAccessTab('leads') && (
            <LeadsKanbanView
              onGenerateQuote={handleGenerateQuoteFromLead}
            />
          )}

          {activeTab === 'whatsapp' && canAccessTab('whatsapp') && <WhatsAppAiView />}

          {activeTab === 'calendar' && canAccessTab('calendar') && <ScheduleCalendarView />}

          {activeTab === 'masters' && canAccessTab('masters') && <MastersHubView />}

          {activeTab === 'sales' && canAccessTab('sales') && (
            <SalesOperationsView
              initialLead={quoteLead}
              onClearInitialLead={handleClearQuoteLead}
            />
          )}

          {activeTab === 'procurement' && canAccessTab('procurement') && <ProcurementView />}

          {activeTab === 'production' && canAccessTab('production') && <ProductionView />}

          {activeTab === 'quality' && canAccessTab('quality') && <QualityPdiView />}

          {activeTab === 'inventory' && canAccessTab('inventory') && <InventoryView />}

          {activeTab === 'warranty' && canAccessTab('warranty') && <WarrantyAmcView />}

          {activeTab === 'accounting' && canAccessTab('accounting') && <FinancialAccountingView />}

          {activeTab === 'reports' && canAccessTab('reports') && <ReportsHubView />}

          {activeTab === 'automation' && currentUser?.role === 'ADMIN' && <WorkflowCanvasView />}

          {activeTab === 'users' && currentUser?.role === 'ADMIN' && <UserManagementView />}
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
