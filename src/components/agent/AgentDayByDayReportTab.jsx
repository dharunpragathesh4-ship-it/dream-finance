import React, { useState } from 'react';
import { exportToCsv, formatMonthLabel, formatShortDate } from '../../utils/formatters.js';

export default function AgentDayByDayReportTab({ state, agent }) {
  const [selectedMonth, setSelectedMonth] = useState('ALL');

  const dateMap = new Map();

  for (const loan of state.loans) {
    if (loan.agentId !== agent.id) continue;

    const sector = state.sectors.find(s => s.id === loan.sectorId);
    const sectorName = sector ? sector.name : loan.sectorId;

    for (const inst of loan.schedule || []) {
      const emiTotal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
      const amount = inst.status === 'Paid' ? emiTotal : Number(inst.paidAmount || 0);
      if (amount <= 0 || !inst.paidDate) continue;
      const dateStr = String(inst.paidDate).slice(0, 10);

      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          centres: new Set(),
          emiCount: 0,
          cycleACount: 0,
          cycleBCount: 0,
          totalAmount: 0,
        });
      }
      const entry = dateMap.get(dateStr);
      entry.centres.add(sectorName);
      entry.emiCount += 1;
      if (loan.cycleId === 'CYCLE-A') entry.cycleACount += 1;
      else entry.cycleBCount += 1;
      entry.totalAmount += amount;
    }
  }

  const allRows = Array.from(dateMap.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(r => ({ ...r, centresList: Array.from(r.centres) }));

  const availableMonths = Array.from(new Set(allRows.map(r => r.date.slice(0, 7)))).sort((a, b) =>
    b.localeCompare(a)
  );

  const rows = selectedMonth === 'ALL' ? allRows : allRows.filter(r => r.date.startsWith(selectedMonth));
  const totalEmis = rows.reduce((sum, r) => sum + r.emiCount, 0);
  const totalAmount = rows.reduce((sum, r) => sum + r.totalAmount, 0);

  const handleExport = () => {
    const headers = ['Date', 'Centres', 'Cycle A', 'Cycle B', 'Total EMIs', 'Amount Collected'];
    const csvRows = rows.map(r => [
      formatShortDate(r.date),
      r.centresList.join('; '),
      r.cycleACount,
      r.cycleBCount,
      r.emiCount,
      r.totalAmount,
    ]);
    exportToCsv(`day-by-day-collection-${agent.name.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`, headers, csvRows);
  };

  return (
    <div className="bg-white rounded-[16px] p-4 sm:p-5 md:p-6 border border-[#B6C9B2] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#202C24]">
            Day-by-Day Collection Report
          </h3>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 text-sm w-full sm:w-auto">
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-xs font-medium text-[#202C24]"
          >
            <option value="ALL">All Months ({allRows.length} days)</option>
            {availableMonths.map(m => (
              <option key={m} value={m}>{formatMonthLabel(m)}</option>
            ))}
          </select>
          <span className="text-xs font-semibold text-[#496B50] tabular-nums">
            {totalEmis} EMIs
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

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead>
              <tr className="bg-[#E8EFE5] text-[#202C24] uppercase text-xs tracking-wider">
                <th scope="col" className="py-2.5 px-3 font-semibold rounded-l-[10px]">Date</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Centres</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Cycle A</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Cycle B</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Total EMIs</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right rounded-r-[10px]">Amount Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5] font-medium">
              {rows.map(row => (
                <tr key={row.date} className="hover:bg-[#E8EFE5]/45 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-[#202C24] whitespace-nowrap">
                    {formatShortDate(row.date)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#496B50]">
                    {row.centresList.join(', ')}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#496B50]">{row.cycleACount}</td>
                  <td className="py-2.5 px-3 text-right text-[#496B50]">{row.cycleBCount}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#202C24]">{row.emiCount}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#496B50]">
                    ₹{row.totalAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-10 text-center text-sm text-[#496B50]">
          No collections recorded for {agent.name} in the selected period.
        </div>
      )}
    </div>
  );
}
