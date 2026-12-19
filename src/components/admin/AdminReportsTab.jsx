import React from 'react';
import { formatMonthLabel, formatShortDate } from '../../utils/formatters.js';

export default function AdminReportsTab({ store, selectedReportMonth, setSelectedReportMonth }) {
  const report = store.getCompanyFinancialReport(selectedReportMonth);
  const summary = report.summary;
  const cm = report.currentMonth;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#202C24]">Company Reports</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#202C24] text-white text-sm font-semibold rounded-[8px] flex items-center gap-1.5 cursor-pointer"
          >
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#202C24]">Company Portfolio</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                <th className="py-3 pl-6 pr-3 text-left whitespace-nowrap">Cycle</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Active</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Closed</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Accounts</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Disbursed</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Principal Recovered</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Interest Earned</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Total Recovered</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Out. Principal</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Out. Interest</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Total Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {report.cyclesData.map(c => (
                <tr key={c.cycleId}>
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                    {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">{c.activeClients}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#496B50]">{c.closedClients}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{c.totalAccounts}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.totalDisbursed.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalEmiCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingInterest.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{c.totalOutstanding.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.activeLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">{summary.closedLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.totalLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalDisbursed.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalCollected.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.grandTotalOutstanding.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-[#202C24]">Monthly Portfolio</h4>
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="reportMonthSelect" className="text-[#496B50] font-medium">Month</label>
            <select
              id="reportMonthSelect"
              value={report.selectedMonth}
              onChange={e => setSelectedReportMonth(e.target.value)}
              className="bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 font-medium text-[#202C24]"
            >
              {report.availableMonths.map(m => (
                <option key={m} value={m}>{formatMonthLabel(m)} ({m})</option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                <th className="py-3 pl-6 pr-3 text-left">Cycle</th>
                <th className="py-3 px-3 text-right">Disbursed</th>
                <th className="py-3 px-3 text-right">Principal Collected</th>
                <th className="py-3 px-3 text-right">Interest Earned</th>
                <th className="py-3 pl-3 pr-6 text-right">Total Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {report.currentMonthCycles.map(c => (
                <tr key={c.cycleId}>
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                    {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.disbursedAmount.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalCollected.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.disbursedAmount.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.totalPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalCollected.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#202C24]">Closed Accounts</h4>
          <span className="text-sm text-[#496B50] tabular-nums font-medium">{report.closedAccounts.length} Accounts</span>
        </div>
        {report.closedAccounts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#496B50]">No closed loan accounts recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Loan ID</th>
                  <th className="py-3 px-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">Centre</th>
                  <th className="py-3 px-3 text-left">Closed On</th>
                  <th className="py-3 px-3 text-right">Principal</th>
                  <th className="py-3 px-3 text-right">Interest</th>
                  <th className="py-3 pl-3 pr-6 text-right">Total Settled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.closedAccounts.map(acc => (
                  <tr key={acc.loanId}>
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div className="font-semibold text-[#202C24] tabular-nums">{acc.loanId}</div>
                      <div className="text-xs text-[#496B50]">{acc.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-semibold text-[#202C24]">{acc.clientName}</div>
                      <div className="text-xs text-[#496B50] tabular-nums">{acc.mobile}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#202C24]">{acc.sectorName}</div>
                      <div className="text-xs text-[#496B50]">{acc.agentName}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                      {formatShortDate(acc.closureDate)}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                      ₹{acc.paidPrincipal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                      ₹{acc.paidInterest.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                      ₹{acc.totalPaidAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
