import React, { useState } from 'react';
import { exportToCsv, formatShortDate } from '../../utils/formatters.js';

export default function AgentPendingReportTab({ state, agent }) {
  const [cycleFilter, setCycleFilter] = useState('ALL');
  const todayStr = new Date().toISOString().slice(0, 10);

  const pendingRows = [];

  for (const loan of state.loans) {
    if (loan.status !== 'Active') continue;
    if (loan.agentId !== agent.id) continue;

    const overdueInsts = (loan.schedule || []).filter(
      inst => inst.status !== 'Paid' && (inst.status === 'Missed' || (inst.dueDate && inst.dueDate < todayStr))
    );
    if (overdueInsts.length === 0) continue;

    const client = state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: '—' };
    const sector = state.sectors.find(s => s.id === loan.sectorId) || { name: loan.sectorId };
    const pendingAmount = overdueInsts.reduce((sum, inst) => {
      const emiTotal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
      const paid = Number(inst.paidAmount || 0);
      return sum + Math.max(0, emiTotal - paid);
    }, 0);

    pendingRows.push({
      loanId: loan.id,
      clientName: client.name,
      mobile: client.mobile,
      centreName: sector.name,
      agentName: loan.agentName || agent.name,
      cycleId: loan.cycleId,
      cycleName: (loan.cycleName || loan.cycleId).replace(/\s*\([^)]*\)/g, ''),
      dates: overdueInsts.map(inst => formatShortDate(inst.dueDate)),
      emiCount: overdueInsts.length,
      pendingAmount,
    });
  }

  const filtered =
    cycleFilter === 'ALL' ? pendingRows : pendingRows.filter(r => r.cycleId === cycleFilter);

  const totalEmis = filtered.reduce((sum, r) => sum + r.emiCount, 0);
  const totalAmount = filtered.reduce((sum, r) => sum + r.pendingAmount, 0);

  const handleExport = () => {
    const headers = ['Borrower', 'Mobile', 'Centre', 'Agent Name', 'Cycle', 'Pending Dates', 'No. of EMI', 'Pending Amount'];
    const csvRows = filtered.map(r => [
      r.clientName,
      r.mobile,
      r.centreName,
      r.agentName,
      r.cycleName,
      r.dates.join('; '),
      r.emiCount,
      r.pendingAmount,
    ]);
    exportToCsv(`collection-pending-${agent.name.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`, headers, csvRows);
  };

  return (
    <div className="bg-white rounded-[16px] p-4 sm:p-5 md:p-6 border border-[#B6C9B2] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#202C24]">
            Collection Pending Report · {agent.name}
          </h3>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 w-full sm:w-auto">
          <select
            value={cycleFilter}
            onChange={e => setCycleFilter(e.target.value)}
            className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-xs font-medium text-[#202C24]"
          >
            <option value="ALL">All Cycles ({pendingRows.length})</option>
            <option value="CYCLE-A">Cycle A</option>
            <option value="CYCLE-B">Cycle B</option>
          </select>
          <span className="text-xs font-semibold text-[#B93822] tabular-nums">
            {totalEmis} EMIs · ₹{totalAmount.toLocaleString('en-IN')}
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[38px] px-4 py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-xs sm:text-sm font-semibold rounded-[8px] transition-colors cursor-pointer"
          >
            Export Excel
          </button>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead>
              <tr className="bg-[#E8EFE5] text-[#202C24] uppercase text-xs tracking-wider">
                <th scope="col" className="py-2.5 px-3 font-semibold rounded-l-[10px]">Borrower</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Centre</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Agent Name</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Cycle</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Date</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">No. of EMI</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right rounded-r-[10px]">Pending Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5] font-medium">
              {filtered.map(row => (
                <tr key={row.loanId} className="hover:bg-[#E8EFE5]/45 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-[#202C24]">{row.clientName}</div>
                    <div className="text-xs text-[#496B50]">{row.mobile}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#496B50]">{row.centreName}</td>
                  <td className="py-2.5 px-3 text-[#202C24]">{row.agentName}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-bold text-[#202C24]">
                    {row.cycleName}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#496B50]">{row.dates.join(', ')}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#202C24]">{row.emiCount}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#B93822]">
                    ₹{row.pendingAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-10 text-center text-sm text-[#496B50]">
          No pending overdue collections for {agent.name}.
        </div>
      )}
    </div>
  );
}
