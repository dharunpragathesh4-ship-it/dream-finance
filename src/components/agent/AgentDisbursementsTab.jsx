import React, { useState } from 'react';
import { formatShortDate } from '../../utils/formatters.js';

export default function AgentDisbursementsTab({ state, agent, onConfirmDisbursement }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [disbDates, setDisbDates] = useState({});
  const [disbNotes, setDisbNotes] = useState({});

  const agentRequests = (state.pendingLoanRequests || []).filter(
    r =>
      (r.agentId === agent.id || agent.assignedSectors.includes(r.sectorId)) &&
      (r.status === 'Awaiting Agent Disbursement' || r.status === 'Pending Admin Verification')
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold tracking-tight text-[#202C24]">
          Disbursement
        </h3>
        <span className="px-2.5 py-1 rounded-full bg-[#E8EFE5] text-[#496B50] text-xs font-medium tabular-nums">
          {agentRequests.length} {agentRequests.length === 1 ? 'request' : 'requests'}
        </span>
      </div>

      {agentRequests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agentRequests.map(req => {
            const isSentToAdmin = req.status === 'Pending Admin Verification';
            const dateVal = disbDates[req.id] || todayStr;
            const noteVal = disbNotes[req.id] || '';

            return (
              <div
                key={req.id}
                className="bg-white rounded-[16px] p-5 border border-[#E8EFE5] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-[#202C24] truncate">{req.clientName}</h4>
                      <p className="text-xs text-[#496B50] mt-0.5 break-words">
                        {req.sectorName} · {req.mobile}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                        isSentToAdmin
                          ? 'bg-[#E8EFE5] text-[#496B50]'
                          : 'bg-[#202C24] text-white'
                      }`}
                    >
                      {isSentToAdmin ? 'Sent to Admin' : 'Ready to Disburse'}
                    </span>
                  </div>

                  <div className="p-3 rounded-[12px] bg-[#E8EFE5]/60 text-xs space-y-1.5">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="text-[#496B50]">Sanctioned Amount</span>
                      <span className="font-semibold text-[#202C24] tabular-nums text-right">
                        ₹{Number(req.principal).toLocaleString('en-IN')} ({req.cycleName})
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="text-[#496B50]">Required Mode (Admin)</span>
                      <span className="font-semibold text-[#202C24] text-right">{req.disbursementMode}</span>
                    </div>
                  </div>
                </div>

                {isSentToAdmin ? (
                  <div className="p-3 rounded-[12px] border border-[#B6C9B2] bg-white text-xs text-[#496B50] space-y-1">
                    <div className="font-semibold text-[#202C24]">
                      Awaiting Admin Verification
                    </div>
                    <div>
                      Disbursed on <strong className="text-[#202C24]">{formatShortDate(req.agentDisbursedDate)}</strong> via {req.disbursementMode}.
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      onConfirmDisbursement(req.id, dateVal, noteVal);
                    }}
                    className="space-y-3 pt-2 border-t border-[#E8EFE5]"
                  >
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">
                        Disbursement Date
                      </label>
                      <input
                        type="date"
                        required
                        value={dateVal}
                        onChange={e => setDisbDates(prev => ({ ...prev, [req.id]: e.target.value }))}
                        className="w-full bg-white border border-[#B6C9B2] rounded-[10px] px-3 py-2 text-xs text-[#202C24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#202C24] mb-1">
                        Verification Note (optional)
                      </label>
                      <input
                        type="text"
                        value={noteVal}
                        onChange={e => setDisbNotes(prev => ({ ...prev, [req.id]: e.target.value }))}
                        placeholder={`Disbursed via ${req.disbursementMode}`}
                        className="w-full bg-white border border-[#B6C9B2] rounded-[10px] px-3 py-2 text-xs text-[#202C24]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#202C24] hover:bg-[#496B50] text-white text-xs font-semibold rounded-[10px] transition-colors cursor-pointer"
                    >
                      Confirm Disbursed &amp; Send to Admin
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-[16px] border border-[#E8EFE5] py-14 px-6 text-center">
          <p className="text-sm font-medium text-[#202C24]">No pending disbursements</p>
          <p className="text-xs text-[#496B50] mt-1">
            Admin-approved loans appear here with their disbursement mode.
          </p>
        </div>
      )}
    </div>
  );
}
