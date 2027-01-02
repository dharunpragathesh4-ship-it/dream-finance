import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { store } from '../store/stateManager.js';
import { clearAuthToken, getAuthToken } from '../services/api.js';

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

  // Accessible toast notifications (replaces window.alert)
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  }, []);

  useEffect(() => {
    store.setSyncErrorHandler((err) => {
      showToast(`Server sync failed: ${err.message}. Restored latest server data.`, 'error');
    });
    const unsubscribe = store.subscribe(() => {
      setStoreVersion(v => v + 1);
    });
    if (getAuthToken()) {
      store.syncFromServer().then(ok => {
        if (!ok) {
          showToast('Unable to reach database server. Showing last synced view.', 'error');
        }
      });
    } else if (auth.isAuthenticated) {
      logout();
    }
    return () => {
      store.setSyncErrorHandler(null);
      unsubscribe();
    };
  }, []);

  const loginSuccess = useCallback((user) => {
    const nextUser = {
      username: user.username,
      role: user.role,
      profileId: user.profileId || null,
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
    if (getAuthToken()) {
      store.syncFromServer();
    }
    window.scrollTo(0, 0);
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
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

  const LOAN_TABS = ['collections', 'overdue', 'disbursements', 'new_loan'];
  const REPORT_TABS = ['active_clients', 'day_by_day_report', 'pending_report', 'referral_report', 'cash_recon', 'expenses'];

  const setAgentSection = useCallback((section) => {
    setAgentSectionState(section);
    setAgentTabState(prev => {
      if (section === 'loans' && !LOAN_TABS.includes(prev)) {
        return 'collections';
      }
      if (section === 'reports' && !REPORT_TABS.includes(prev)) {
        return 'active_clients';
      }
      return prev;
    });
    window.scrollTo(0, 0);
  }, []);

  const setAgentTab = useCallback((tab) => {
    setAgentTabState(tab);
    setAgentSectionState(LOAN_TABS.includes(tab) ? 'loans' : 'reports');
  }, []);

  const openReceiptModal = useCallback((receiptNumber) => {
    const receipt = store.state.receipts.find(r => r.receiptNumber === receiptNumber);
    if (!receipt) {
      showToast('Receipt not found', 'error');
      return;
    }
    setReceiptModalNumber(receiptNumber);
  }, [showToast]);

  const closeReceiptModal = useCallback(() => {
    setReceiptModalNumber(null);
  }, []);

  const openClosureModal = useCallback((loanId) => {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) {
      showToast('Loan not found', 'error');
      return;
    }
    setClosureModalLoanId(loanId);
  }, [showToast]);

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
    closeClosureModal,
    toasts,
    showToast,
    dismissToast
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
