import React, { useEffect, useState } from 'react';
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

  if (!isAuthenticated) return null;

  const activeCls = 'min-h-[38px] px-3 py-1.5 text-[13px] sm:text-sm font-bold text-[#202C24] transition-colors duration-300 ease-in-out whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center';
  const inactiveCls = 'min-h-[38px] px-3 py-1.5 text-[13px] sm:text-sm font-medium text-[#496B50] hover:text-[#202C24] transition-colors duration-300 ease-in-out whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center';

  return (
    <header
      id="appHeader"
      style={{ maxWidth: `${maxWidth}px` }}
      className="no-print sticky top-3 z-40 mx-auto w-[calc(100%-2rem)] rounded-full bg-white/95 backdrop-blur-md border border-[#B6C9B2] shadow-lg shadow-[#202C24]/10 transition-[max-width] duration-200 ease-out"
    >
      <div className="pl-5 pr-[5px]">
        <div className="flex items-center justify-between h-12 gap-2">
          <div className="flex items-center">
            <h1 className="text-sm sm:text-base font-extrabold text-[#202C24] leading-tight tracking-tight flex items-center gap-1.5 whitespace-nowrap">
              <span>Dream Finance</span>
            </h1>
          </div>

          {currentRole === 'client' && (
            <nav id="clientHeaderNav" aria-label="Loan views" className="relative grid grid-cols-2 items-center shrink-0">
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
            <nav id="agentHeaderNav" aria-label="Agent sections" className="relative grid grid-cols-2 items-center shrink-0">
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="logoutBtn"
              type="button"
              onClick={logout}
              title="Sign Out"
              className="min-h-[38px] px-3.5 py-1.5 bg-[#E8EFE5] text-[#202C24] rounded-full text-xs font-bold border border-[#B6C9B2] transition-colors whitespace-nowrap shrink-0 inline-flex items-center cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
