import React from 'react';

export default function AdminOverviewTab({ state, store, pendingCount, onNavigateTab }) {
  const weeklyData = store.getWeeklyFinancialReport();
  const summary = weeklyData.summary;
  const activeLoans = state.loans.filter(l => l.status === 'Active');
  const totalDisbursed = activeLoans.reduce((sum, l) => sum + l.principal, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-[20px] border border-[#496B50]/40 overflow-hidden bg-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px text-center text-white">
        <div className="bg-[#202C24] p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Total Active Loans</div>
          <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">{activeLoans.length} Loans</p>
          <p className="text-sm text-[#B6C9B2] tabular-nums mt-1">
            Disbursed Capital: ₹{totalDisbursed.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-[#202C24] p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Total Collections To Date</div>
          <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalCollected.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-[#202C24] p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Outstanding Principal</div>
          <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-[#202C24] p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Outstanding Interest</div>
          <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalOutstandingInterest.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="p-4 sm:p-5 bg-[#E8EFE5] border border-[#B6C9B2] rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#E8EFE5] text-[#496B50] rounded-xl shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#202C24]">
                {pendingCount} Loan Applications Awaiting Administrator Review
              </h4>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('approvals')}
            className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#496B50] text-white rounded-xl text-sm font-bold transition-all shrink-0 cursor-pointer"
          >
            Review Queue →
          </button>
        </div>
      )}

      <div className="bg-white p-4 sm:p-6 rounded-[12px] border border-[#B6C9B2]">
        <h3 className="text-base font-bold text-[#202C24] mb-4">Loan Cycle Portfolio Distribution</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#B6C9B2]">
                <th className="py-3 px-3">Loan Cycle</th>
                <th className="py-3 px-3">Principal</th>
                <th className="py-3 px-3">Active Borrowers</th>
                <th className="py-3 px-3">Principal Repaid</th>
                <th className="py-3 px-3">Interest Paid</th>
                <th className="py-3 px-3">Total Collections To Date</th>
                <th className="py-3 px-3">Outstanding Principal</th>
                <th className="py-3 px-3">Outstanding Interest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {weeklyData.cyclesData.map(c => (
                <tr key={c.cycleId}>
                  <td className="py-3 px-3 font-bold text-[#202C24]">{c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                  <td className="py-3 px-3 tabular-nums font-bold">₹{c.principalAmount}</td>
                  <td className="py-3 px-3">{c.activeClients}</td>
                  <td className="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹{c.totalEmiCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹{c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 tabular-nums text-[#B93822] font-bold">₹{c.outstandingInterest.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
