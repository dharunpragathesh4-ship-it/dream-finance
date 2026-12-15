import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { store } from '../store/stateManager.js';

const AUTH_STORAGE_KEY = 'DREAM_FINANCE_AUTH_V1';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const savedAuth = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed && parsed.role) {
          return {
            isAuthenticated: true,
            currentUser: parsed,
            currentRole: parsed.role
          };
        }
      }
    } catch (e) {
      console.warn('Could not restore auth session:', e);
    }
    return {
      isAuthenticated: false,
      currentUser: null,
      currentRole: 'client'
    };
  });

  const [storeVersion, setStoreVersion] = useState(0);

  // Header-synced portal sub-navigation
  const [clientSubTab, setClientSubTabState] = useState('active');
  const [agentSection, setAgentSectionState] = useState('loans');
  const [agentTab, setAgentTabState] = useState('collections');

  // Global modals
  const [receiptModalNumber, setReceiptModalNumber] = useState(null);
  const [closureModalLoanId, setClosureModalLoanId] = useState(null);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setStoreVersion(v => v + 1);
    });
    return unsubscribe;
  }, []);

  const loginSuccess = useCallback((user) => {
    const nextUser = {
      username: user.username,
      role: user.role,
      displayName: user.displayName
    };
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } catch (e) {
      console.warn('Could not persist auth session:', e);
    }
    setAuth({
      isAuthenticated: true,
      currentUser: nextUser,
      currentRole: user.role
    });
    window.scrollTo(0, 0);
  }, []);

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not clear auth session:', e);
    }
    setAuth({
      isAuthenticated: false,
      currentUser: null,
      currentRole: 'client'
    });
    setReceiptModalNumber(null);
    setClosureModalLoanId(null);
    window.scrollTo(0, 0);
  }, []);

  const setClientSubTab = useCallback((tab) => {
    setClientSubTabState(tab);
    window.scrollTo(0, 0);
  }, []);

  const setAgentSection = useCallback((section) => {
    setAgentSectionState(section);
    setAgentTabState(prev => {
      if (section === 'loans' && !['collections', 'new_loan'].includes(prev)) {
        return 'collections';
      }
      if (section === 'reports' && !['active_clients', 'referral_report', 'cash_recon'].includes(prev)) {
        return 'active_clients';
      }
      return prev;
    });
    window.scrollTo(0, 0);
  }, []);

  const setAgentTab = useCallback((tab) => {
    setAgentTabState(tab);
    setAgentSectionState(['collections', 'new_loan'].includes(tab) ? 'loans' : 'reports');
  }, []);

  const openReceiptModal = useCallback((receiptNumber) => {
    const receipt = store.state.receipts.find(r => r.receiptNumber === receiptNumber);
    if (!receipt) {
      alert('Receipt not found');
      return;
    }
    setReceiptModalNumber(receiptNumber);
  }, []);

  const closeReceiptModal = useCallback(() => {
    setReceiptModalNumber(null);
  }, []);

  const openClosureModal = useCallback((loanId) => {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) {
      alert('Loan not found');
      return;
    }
    setClosureModalLoanId(loanId);
  }, []);

  const closeClosureModal = useCallback(() => {
    setClosureModalLoanId(null);
  }, []);

  const value = {
    isAuthenticated: auth.isAuthenticated,
    currentUser: auth.currentUser,
    currentRole: auth.currentRole,
    loginSuccess,
    logout,
    store,
    state: store.state,
    storeVersion,
    clientSubTab,
    setClientSubTab,
    agentSection,
    setAgentSection,
    agentTab,
    setAgentTab,
    receiptModalNumber,
    openReceiptModal,
    closeReceiptModal,
    closureModalLoanId,
    openClosureModal,
    closeClosureModal
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
