import React, { useState } from 'react';
import { exportToCsv } from '../../utils/formatters.js';
import SelectMenu from '../SelectMenu.jsx';
import ForceCloseModal from '../ForceCloseModal.jsx';
import { useApp } from '../../context/AppContext.jsx';

export default function AgentActiveClientsTab({ store }) {
  const { showToast } = useApp();
  const [selectedCentre, setSelectedCentre] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [forceCloseLoanTarget, setForceCloseLoanTarget] = useState(null);

  const allActiveClients = store.getActiveClientsReport().filter(item => Boolean(item.activeLoan));

  const centreOptions = [
    { value: 'ALL', label: 'All Centres' },
    ...Array.from(new Set(allActiveClients.map(item => item.sectorName)))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .map(name => ({ value: name, label: name })),
  ];

  const q = searchQuery.trim().toLowerCase();
  const activeClients = allActiveClients.filter(item => {
    if (selectedCentre !== 'ALL' && item.sectorName !== selectedCentre) return false;
    if (q && !String(item.client.name || '').toLowerCase().includes(q)) return false;
    return true;
  });

  const handleExport = () => {
    const headers = ['Client Name', 'Mobile', 'Centre', 'Cycle', 'Principal', 'Weekly EMI', 'Paid / Tenure', 'Outstanding'];
    const rows = activeClients.map(({ client, sectorName, activeLoan }) => [
      client.name,
      client.mobile,
      sectorName,
      activeLoan.cycleName.replace(/\s*\([^)]*\)/g, ''),
      activeLoan.principal,
      activeLoan.weeklyEmi,
      `="${activeLoan.totalPaidWeeks}/${activeLoan.tenureWeeks}"`,
      activeLoan.totalOutstanding,
    ]);
    exportToCsv(`active-clients-report-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="bg-white rounded-[12px] p-4 sm:p-5 md:p-6 border border-[#B6C9B2]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-[#202C24]">Active Clients Report</h3>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 text-sm text-[#496B50] tabular-nums w-full sm:w-auto">
          <span>
            <strong className="text-[#202C24] font-semibold">{activeClients.length}</strong> active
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

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-5">
        <div className="flex-1 min-w-0">
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search client by name..."
            className="w-full min-h-[40px] bg-white border border-[#B6C9B2] focus:border-[#496B50] focus:outline-none rounded-[10px] px-3.5 py-2 text-sm text-[#202C24] placeholder:text-[#496B50]/70"
          />
        </div>
        <div className="w-full sm:w-64">
          <SelectMenu value={selectedCentre} onChange={setSelectedCentre} options={centreOptions} />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead>
            <tr className="bg-[#E8EFE5] text-[#202C24] uppercase text-xs tracking-wider">
              <th scope="col" className="py-2.5 px-3 font-semibold rounded-l-[12px]">Client</th>
              <th scope="col" className="py-2.5 px-3 font-semibold">Centre</th>
              <th scope="col" className="py-2.5 px-3 font-semibold">Active Loan</th>
              <th scope="col" className="py-2.5 px-3 font-semibold text-right">Weekly EMI</th>
              <th scope="col" className="py-2.5 px-3 font-semibold">Paid / Tenure</th>
              <th scope="col" className="py-2.5 px-3 font-semibold text-right">Outstanding</th>
              <th scope="col" className="py-2.5 px-3 font-semibold text-right rounded-r-[12px]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EFE5] font-medium">
            {activeClients.map(item => {
              const c = item.client;
              const l = item.activeLoan;
              return (
                <tr key={c.id} className="hover:bg-[#E8EFE5]/45 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-[#202C24]">{c.name}</div>
                    <div className="text-xs text-[#496B50]">{c.mobile}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#496B50]">{item.sectorName}</td>
                  <td className="py-2.5 px-3">
                    {l ? (
                      <>
                        <div className="font-semibold text-[#202C24]">{l.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                        <div className="text-xs text-[#496B50] whitespace-nowrap">
                          Principal: ₹{Number(l.principal).toLocaleString('en-IN')}
                        </div>
                      </>
                    ) : (
                      <span className="text-[#496B50]">No active loan</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#202C24] whitespace-nowrap">
                    {l ? `₹${Number(l.weeklyEmi).toLocaleString('en-IN')}` : '-'}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#202C24] whitespace-nowrap">
                    {l ? `${l.totalPaidWeeks}/${l.tenureWeeks}` : '-'}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-semibold whitespace-nowrap ${l ? 'text-[#202C24]' : 'text-[#496B50]'}`}>
                    {l ? `₹${Number(l.totalOutstanding).toLocaleString('en-IN')}` : '₹0'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    {l && (
                      <button
                        type="button"
                        onClick={() => setForceCloseLoanTarget(l)}
                        className="px-3 py-1.5 rounded-[8px] bg-[#202C24] hover:bg-[#496B50] text-white text-xs font-semibold cursor-pointer"
                      >
                        Force Close
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ForceCloseModal
        loan={forceCloseLoanTarget}
        onClose={() => setForceCloseLoanTarget(null)}
        onConfirm={({ loanId, mode, referenceId, remarks }) => {
          try {
            const res = store.forecloseLoan({
              loanId,
              mode,
              referenceId,
              remarks,
              agentId: forceCloseLoanTarget?.agentId,
            });
            setForceCloseLoanTarget(null);
            showToast(
              `Loan ${loanId} force closed! Settled ₹${res.totalSettlementAmount.toLocaleString('en-IN')}.`,
              'success'
            );
          } catch (err) {
            showToast(`Error: ${err.message}`, 'error');
          }
        }}
      />
    </div>
  );
}
