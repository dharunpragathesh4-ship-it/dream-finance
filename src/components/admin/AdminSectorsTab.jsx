import React from 'react';

export default function AdminSectorsTab({ state, onOpenAddSectorModal }) {
  return (
    <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#202C24]">Centres &amp; Coastal Localities</h3>
        <button
          type="button"
          onClick={onOpenAddSectorModal}
          className="min-h-[38px] px-3.5 py-2 bg-[#202C24] text-white text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
        >
          + Add Centre
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
              <th className="py-3 pl-6 pr-3 text-left">Code</th>
              <th className="py-3 px-3 text-left">Centre &amp; Locality</th>
              <th className="py-3 px-3 text-left">Collection Days</th>
              <th className="py-3 px-3 text-left">Primary Agent</th>
              <th className="py-3 pl-3 pr-6 text-right">Active Loans</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EFE5]">
            {state.sectors.map(sector => {
              const clientCount = state.loans.filter(l => l.sectorId === sector.id && l.status === 'Active').length;
              const defaultAgent = state.agents.find(a => a.id === sector.defaultAgentId);
              return (
                <tr key={sector.id}>
                  <td className="py-3.5 pl-6 pr-3 whitespace-nowrap tabular-nums font-medium text-[#496B50]">
                    {sector.id}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="font-semibold text-[#202C24]">{sector.name}</div>
                    <div className="text-xs text-[#496B50]">{sector.locality}</div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap font-medium text-[#202C24]">
                    {sector.collectionDays.join(', ')}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap font-medium text-[#202C24]">
                    {defaultAgent ? defaultAgent.name : 'Unassigned'}
                  </td>
                  <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                    {clientCount}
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
