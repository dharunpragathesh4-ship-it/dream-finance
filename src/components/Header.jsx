import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Header() {
  const {
    isAuthenticated,
    currentRole,
    logout,
    clientSubTab,
    setClientSubTab,
    agentSection,
    setAgentSection
  } = useApp();

  const [maxWidth, setMaxWidth] = useState(646);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    const updateWidth = () => {
      if (!isAuthenticated) return;
      const minWidth = 646;
      const maxW = 753;
      const progress = Math.min(1, Math.max(0, window.scrollY / 200));
      setMaxWidth(Math.round(minWidth + (maxW - minWidth) * progress));
    };
    updateWidth();
    window.addEventListener('scroll', updateWidth, { passive: true });
    return () => window.removeEventListener('scroll', updateWidth);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [isAuthenticated, currentRole]);

  if (!isAuthenticated) return null;

  const activeCls = 'min-h-[38px] px-3 py-1.5 text-[13px] sm:text-sm font-bold text-[#202C24] transition-colors duration-300 ease-in-out whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center';
  const inactiveCls = 'min-h-[38px] px-3 py-1.5 text-[13px] sm:text-sm font-medium text-[#496B50] hover:text-[#202C24] transition-colors duration-300 ease-in-out whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center';

  const mobileNavItemCls = (active) =>
    `w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-left flex items-center justify-between transition-colors cursor-pointer ${
      active
        ? 'bg-[#202C24] text-white'
        : 'text-[#202C24] hover:bg-[#E8EFE5]'
    }`;

  return (
    <header
      ref={headerRef}
      id="appHeader"
      style={{ maxWidth: `${maxWidth}px` }}
      className="no-print sticky top-3 z-40 mx-auto w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] rounded-full bg-white/95 backdrop-blur-md border border-[#B6C9B2] shadow-lg shadow-[#202C24]/10 transition-[max-width] duration-200 ease-out"
    >
      <div className="pl-4 sm:pl-5 pr-[5px]">
        <div className="flex items-center justify-between h-12 gap-2">
          <div className="flex items-center min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-[#202C24] leading-tight tracking-tight flex items-center gap-1.5 whitespace-nowrap truncate">
              <span>Dream Finance</span>
            </h1>
          </div>

          {currentRole === 'client' && (
            <nav id="clientHeaderNav" aria-label="Loan views" className="hidden sm:grid relative grid-cols-2 items-center shrink-0">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-1 left-0 w-1/2 flex justify-center transition-transform duration-300 ease-in-out ${
                  clientSubTab === 'closed' ? 'translate-x-full' : 'translate-x-0'
                }`}
              >
                <span className="h-[2px] w-8 rounded-full bg-[#496B50]" />
              </span>
              <button
                id="headerTab_active"
                type="button"
                onClick={() => setClientSubTab('active')}
                aria-pressed={clientSubTab === 'active'}
                className={clientSubTab === 'active' ? activeCls : inactiveCls}
              >
                Active Loans
              </button>
              <button
                id="headerTab_closed"
                type="button"
                onClick={() => setClientSubTab('closed')}
                aria-pressed={clientSubTab === 'closed'}
                className={clientSubTab === 'closed' ? activeCls : inactiveCls}
              >
                Closed Loans
              </button>
            </nav>
          )}

          {currentRole === 'agent' && (
            <nav id="agentHeaderNav" aria-label="Agent sections" className="hidden sm:grid relative grid-cols-2 items-center shrink-0">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-1 left-0 w-1/2 flex justify-center transition-transform duration-300 ease-in-out ${
                  agentSection === 'reports' ? 'translate-x-full' : 'translate-x-0'
                }`}
              >
                <span className="h-[2px] w-7 rounded-full bg-[#496B50]" />
              </span>
              <button
                id="agentHeaderTab_loans"
                type="button"
                onClick={() => setAgentSection('loans')}
                aria-pressed={agentSection === 'loans'}
                className={agentSection === 'loans' ? activeCls : inactiveCls}
              >
                Loans
              </button>
              <button
                id="agentHeaderTab_reports"
                type="button"
                onClick={() => setAgentSection('reports')}
                aria-pressed={agentSection === 'reports'}
                className={agentSection === 'reports' ? activeCls : inactiveCls}
              >
                Reports
              </button>
            </nav>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="logoutBtn"
              type="button"
              onClick={logout}
              title="Sign Out"
              className="hidden sm:inline-flex min-h-[38px] px-3.5 py-1.5 bg-[#E8EFE5] text-[#202C24] rounded-full text-xs font-bold border border-[#B6C9B2] transition-colors whitespace-nowrap shrink-0 items-center cursor-pointer"
            >
              Logout
            </button>

            <button
              id="mobileMenuBtn"
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobileNavMenu"
              className="sm:hidden inline-flex items-center justify-center w-[40px] h-[40px] rounded-full bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobileNavMenu"
          role="region"
          aria-label="Mobile navigation"
          className="sm:hidden absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white/95 backdrop-blur-md border border-[#B6C9B2] shadow-xl shadow-[#202C24]/15 p-3 space-y-1.5 animate-fadeIn"
        >
          {currentRole === 'client' && (
            <nav aria-label="Mobile loan views" className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setClientSubTab('active');
                  setMobileMenuOpen(false);
                }}
                aria-pressed={clientSubTab === 'active'}
                className={mobileNavItemCls(clientSubTab === 'active')}
              >
                <span>Active Loans</span>
                {clientSubTab === 'active' && <span className="text-xs">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClientSubTab('closed');
                  setMobileMenuOpen(false);
                }}
                aria-pressed={clientSubTab === 'closed'}
                className={mobileNavItemCls(clientSubTab === 'closed')}
              >
                <span>Closed Loans</span>
                {clientSubTab === 'closed' && <span className="text-xs">✓</span>}
              </button>
            </nav>
          )}

          {currentRole === 'agent' && (
            <nav aria-label="Mobile agent sections" className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setAgentSection('loans');
                  setMobileMenuOpen(false);
                }}
                aria-pressed={agentSection === 'loans'}
                className={mobileNavItemCls(agentSection === 'loans')}
              >
                <span>Loans</span>
                {agentSection === 'loans' && <span className="text-xs">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAgentSection('reports');
                  setMobileMenuOpen(false);
                }}
                aria-pressed={agentSection === 'reports'}
                className={mobileNavItemCls(agentSection === 'reports')}
              >
                <span>Reports</span>
                {agentSection === 'reports' && <span className="text-xs">✓</span>}
              </button>
            </nav>
          )}

          {currentRole === 'admin' && (
            <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#496B50]">
              Branch Administrator Portal
            </div>
          )}

          <div className="pt-1.5 border-t border-[#E8EFE5]">
            <button
              id="mobileLogoutBtn"
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                logout();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] text-sm font-bold text-center transition-colors cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
