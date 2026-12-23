import React, { useState } from 'react';
import { formatShortDate } from '../../utils/formatters.js';

export default function AgentOverdueTab({ state, agent, onOpenCollectModal }) {
  const [selectedCentre, setSelectedCentre] = useState('ALL');
  const [expandedDates, setExpandedDates] = useState({});
  const todayStr = new Date().toISOString().slice(0, 10);

  const isOverdueInst = (inst) =>
    inst && inst.status !== 'Paid' && (inst.status === 'Missed' || (inst.dueDate && inst.dueDate < todayStr));

  const overdueEntries = [];
  for (const loan of state.loans) {
    if (loan.status !== 'Active') continue;
    const isAgentLoan = agent.assignedSectors.includes(loan.sectorId) || loan.agentId === agent.id;
    if (!isAgentLoan) continue;

    const overdueInsts = (loan.schedule || []).filter(isOverdueInst);
    if (overdueInsts.length === 0) continue;

    const client = state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: '—' };
    const sector = state.sectors.find(s => s.id === loan.sectorId) || { id: loan.sectorId, name: '—' };
    const totalOverdueAmount = overdueInsts.reduce((sum, inst) => {
      const emiTotal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
      const paid = Number(inst.paidAmount || 0);
      return sum + Math.max(0, emiTotal - paid);
    }, 0);

    overdueEntries.push({
      loan,
      client,
      sector,
      overdueInsts,
      earliestWeek: overdueInsts[0].week,
      totalOverdueAmount,
    });
  }

  const overdueCentres = Array.from(
    new Map(overdueEntries.map(e => [e.sector.id, e.sector])).values()
  );

  const filtered =
    selectedCentre === 'ALL'
      ? overdueEntries
      : overdueEntries.filter(e => e.sector.id === selectedCentre);

  const totalOverdueSum = filtered.reduce((sum, e) => sum + e.totalOverdueAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#202C24]">Overdue Payments</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[#F28B7A]/15 text-[#B93822] text-xs font-medium tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'borrower' : 'borrowers'} · ₹{totalOverdueSum.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {overdueCentres.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCentre('ALL')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedCentre === 'ALL'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#E8EFE5] hover:border-[#B6C9B2]'
            }`}
          >
            All
          </button>
          {overdueCentres.map(sec => {
            const count = overdueEntries.filter(e => e.sector.id === sec.id).length;
            const isSelected = selectedCentre === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedCentre(sec.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#202C24] text-white'
                    : 'bg-white text-[#496B50] border border-[#E8EFE5] hover:border-[#B6C9B2]'
                }`}
              >
                {sec.name}
              </button>
            );
          })}
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(({ loan, client, sector, overdueInsts, earliestWeek, totalOverdueAmount }) => (
            <div
              key={loan.id}
              className="bg-white rounded-[16px] p-5 border border-[#E8EFE5] hover:border-[#B6C9B2] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-[#202C24] truncate">{client.name}</h4>
                    <p className="text-xs text-[#496B50] mt-0.5 truncate">{sector.name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F28B7A]/15 text-[#B93822] text-[11px] font-medium shrink-0 tabular-nums">
                    {overdueInsts.length} {overdueInsts.length === 1 ? 'EMI' : 'EMIs'} overdue
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#496B50] tabular-nums">
                  <span>
                    {(expandedDates[loan.id] ? overdueInsts : overdueInsts.slice(0, 2))
                      .map(inst => formatShortDate(inst.dueDate))
                      .join(' · ')}
                  </span>
                  {overdueInsts.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDates(prev => ({ ...prev, [loan.id]: !prev[loan.id] }))
                      }
                      className="px-2 py-0.5 rounded-full bg-[#E8EFE5] hover:bg-[#B6C9B2]/50 text-[#202C24] text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      {expandedDates[loan.id] ? 'Show less' : `+${overdueInsts.length - 2} more`}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E8EFE5]/80 text-xs">
                  <a href={`tel:${client.mobile}`} className="text-[#496B50] hover:text-[#202C24] tabular-nums">
                    {client.mobile}
                  </a>
                  <div className="text-right tabular-nums">
                    <span className="text-[#496B50] mr-1.5">Overdue</span>
                    <span className="text-sm font-semibold text-[#B93822]">
                      ₹{totalOverdueAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenCollectModal(loan.id, earliestWeek)}
                className="w-full py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-xs font-medium rounded-[10px] transition-colors cursor-pointer"
              >
                Collect Overdue
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E8EFE5] py-14 px-6 text-center">
          <p className="text-sm font-medium text-[#202C24]">No overdue payments</p>
          <p className="text-xs text-[#496B50] mt-1">
            All scheduled collections up to today are up to date.
          </p>
        </div>
      )}
    </div>
  );
}
