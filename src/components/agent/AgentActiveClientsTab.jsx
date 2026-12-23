import React from 'react';
import { exportToCsv } from '../../utils/formatters.js';

export default function AgentActiveClientsTab({ store }) {
  const activeClients = store.getActiveClientsReport().filter(item => Boolean(item.activeLoan));

  const handleExport = () => {
    const headers = ['Client Name', 'Mobile', 'Centre', 'Cycle', 'Principal', 'Weekly EMI', 'Paid / Tenure', 'Outstanding'];
    const rows = activeClients.map(({ client, sectorName, activeLoan }) => [
      client.name,
      client.mobile,
      sectorName,
      activeLoan.cycleName.replace(/\s*\([^)]*\)/g, ''),
      activeLoan.principal,
      activeLoan.weeklyEmi,
      `${activeLoan.totalPaidWeeks}/${activeLoan.tenureWeeks}`,
      activeLoan.totalOutstanding,
    ]);
    exportToCsv(`active-clients-report-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="bg-white rounded-[12px] p-5 md:p-6 border border-[#B6C9B2]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-[#202C24]">Active Clients Report</h3>
        </div>
        <div className="flex items-center gap-3 text-sm text-[#496B50] tabular-nums">
          <span>
            <strong className="text-[#202C24] font-semibold">{activeClients.length}</strong> active
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-sm font-semibold rounded-[8px] transition-colors cursor-pointer"
          >
            Export Excel
          </button>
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
              <th scope="col" className="py-2.5 px-3 font-semibold text-right rounded-r-[12px]">Outstanding</th>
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
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
