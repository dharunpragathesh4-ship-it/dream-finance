import React from 'react';

export default function AgentCashReconTab({ store, agent }) {
  const recon = store.getDailyCashReconciliation(agent.id);

  return (
    <div className="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2] max-w-2xl mx-auto">
      <div className="flex items-center justify-between pb-4 border-b border-[#B6C9B2] mb-6">
        <div>
          <h3 className="text-lg font-bold text-[#202C24]">Daily Cash Denomination &amp; Reconciliation</h3>
          <p className="text-sm text-[#496B50]">{agent.name}</p>
        </div>
      </div>

      <div className="space-y-6 text-sm">
        <div className="p-4 bg-[#202C24] text-white rounded-[12px] flex justify-between items-center">
          <div>
            <p className="text-[#B6C9B2] text-sm">Total Physical Cash Collected:</p>
            <p className="text-3xl font-semibold tabular-nums mt-0.5 text-[#B6C9B2]">
              ₹{recon.totalCashAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[#B6C9B2]">Receipt:</span>
            <p className="text-xl font-bold tabular-nums">{recon.receiptCount} Slips</p>
          </div>
        </div>

        <div className="bg-[#E8EFE5] p-4 rounded-[12px] border border-[#B6C9B2]">
          <h4 className="font-bold text-[#202C24] mb-3">Denomination Summary:</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(recon.denominationSummary).map(([denom, count]) => {
              const subtotal = (denom === 'coins' ? 1 : Number(denom)) * count;
              return (
                <div key={denom} className="bg-white p-2.5 rounded-xl border border-[#B6C9B2] flex justify-between items-center">
                  <span className="text-[#496B50] font-bold">₹{denom}:</span>
                  <span className="tabular-nums font-bold text-[#202C24]">{count} ({subtotal})</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
