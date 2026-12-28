import React from 'react';

export default function AgentCollectionsTab({
  state,
  agent,
  selectedSectorId,
  setSelectedSectorId,
  onOpenCollectModal,
  onOpenNonPaymentModal,
  onOpenReceiptModal,
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const isCollectionDay = (sector) =>
    Array.isArray(sector?.collectionDays) &&
    sector.collectionDays.some(d => d.toLowerCase() === todayDayName.toLowerCase());

  const assignedSectorObjects = state.sectors.filter(
    s => agent.assignedSectors.includes(s.id) && isCollectionDay(s)
  );
  const todaySectorIds = new Set(assignedSectorObjects.map(s => s.id));
  const activeSectorFilter =
    selectedSectorId !== 'ALL' && todaySectorIds.has(selectedSectorId) ? selectedSectorId : 'ALL';

  const getCurrentDayInstalment = (loan) =>
    (loan.schedule || []).find(
      s => s.status !== 'Paid' && s.status !== 'Missed' && s.dueDate >= todayStr
    ) || (loan.schedule || []).find(s => s.status === 'Paid' && s.paidDate === todayStr);

  const eligibleLoans = state.loans.filter(l => {
    if (l.status !== 'Active') return false;
    if (!todaySectorIds.has(l.sectorId)) return false;
    if (activeSectorFilter !== 'ALL' && l.sectorId !== activeSectorFilter) return false;
    if (!(agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)) return false;
    return Boolean(getCurrentDayInstalment(l));
  });

  const allAgentLoansCount = state.loans.filter(
    l =>
      l.status === 'Active' &&
      todaySectorIds.has(l.sectorId) &&
      (agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold tracking-tight text-[#202C24]">
          Today&apos;s Collections
        </h3>
        <span className="px-2.5 py-1 rounded-full bg-[#E8EFE5] text-[#496B50] text-xs font-medium">
          {todayDayName}
        </span>
      </div>

      {assignedSectorObjects.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setSelectedSectorId('ALL')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeSectorFilter === 'ALL'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#E8EFE5] hover:border-[#B6C9B2]'
            }`}
          >
            All
          </button>
          {assignedSectorObjects.map(s => {
            const count = state.loans.filter(l => l.status === 'Active' && l.sectorId === s.id).length;
            const isSelected = activeSectorFilter === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSectorId(s.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#202C24] text-white'
                    : 'bg-white text-[#496B50] border border-[#E8EFE5] hover:border-[#B6C9B2]'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      )}

      {eligibleLoans.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {eligibleLoans.map(loan => {
            const client = state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: '—' };
            const sector = state.sectors.find(s => s.id === loan.sectorId) || { name: '—' };
            const currentInstalment = getCurrentDayInstalment(loan) || loan.schedule[0];
            const isPaid = currentInstalment && currentInstalment.status === 'Paid';
            const isMissed = currentInstalment && currentInstalment.status === 'Missed';

            return (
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
                    <span className="px-2 py-0.5 rounded-full bg-[#E8EFE5]/70 text-[#496B50] text-[11px] font-medium shrink-0">
                      {loan.cycleName.replace(' (Micro-Support)', '')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#E8EFE5]/80 text-xs">
                    <a href={`tel:${client.mobile}`} className="text-[#496B50] hover:text-[#202C24] tabular-nums">
                      {client.mobile}
                    </a>
                    <div className="text-right tabular-nums">
                      <span className="text-[#496B50] mr-1.5">
                        W{currentInstalment ? currentInstalment.week : 1}/{loan.tenureWeeks}
                      </span>
                      <span className="text-sm font-semibold text-[#202C24]">₹{loan.weeklyEmi}</span>
                    </div>
                  </div>
                </div>

                <div>
                  {isPaid ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#496B50]">
                        ✓ Collected (W{currentInstalment.week})
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReceiptModal(currentInstalment.receiptNo)}
                        className="min-h-[36px] px-3 py-1.5 bg-[#E8EFE5]/70 hover:bg-[#E8EFE5] text-[#202C24] text-xs font-medium rounded-[10px] transition-colors cursor-pointer"
                      >
                        Slip
                      </button>
                    </div>
                  ) : isMissed ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#B93822]">
                        Missed
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCollectModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                        className="min-h-[38px] px-3.5 py-1.5 bg-[#202C24] text-white text-xs font-medium rounded-[10px] cursor-pointer"
                      >
                        Retry Collect
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCollectModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                        className="flex-1 min-h-[40px] py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-xs font-medium rounded-[10px] transition-colors cursor-pointer"
                      >
                        Collect ₹{loan.weeklyEmi}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenNonPaymentModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                        className="min-h-[40px] px-3.5 py-2 text-[#496B50] hover:bg-[#E8EFE5]/70 text-xs font-medium rounded-[10px] transition-colors cursor-pointer"
                      >
                        Skip
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E8EFE5] py-14 px-6 text-center">
          <p className="text-sm font-medium text-[#202C24]">
            {assignedSectorObjects.length === 0
              ? `No collections scheduled for ${todayDayName}`
              : 'No active loans in this centre'}
          </p>
          <p className="text-xs text-[#496B50] mt-1">
            {assignedSectorObjects.length === 0
              ? 'Centres and customers open automatically on their collection day.'
              : 'Select another centre above to view its customers.'}
          </p>
        </div>
      )}
    </div>
  );
}
