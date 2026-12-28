import React from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import LoginPage from './components/LoginPage.jsx';
import ClientPortal from './components/ClientPortal.jsx';
import AgentPortal from './pages/AgentPortal.jsx';
import AdminPortal from './pages/AdminPortal.jsx';
import { ReceiptModal, ClosureModal } from './components/ReceiptModal.jsx';
import ToastContainer from './components/ToastContainer.jsx';

function PortalShell() {
  const { isAuthenticated, currentRole } = useApp();

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Header />

      <main id="portalContent" className="flex-1 py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full min-w-0">
        {!isAuthenticated ? (
          <LoginPage />
        ) : currentRole === 'client' ? (
          <ClientPortal />
        ) : currentRole === 'agent' ? (
          <AgentPortal />
        ) : (
          <AdminPortal />
        )}
      </main>

      <Footer />
      <ReceiptModal />
      <ClosureModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PortalShell />
    </AppProvider>
  );
}
