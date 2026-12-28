import React from 'react';

export default function AgentModals({
  state,
  collectTarget,
  collectAmount,
  setCollectAmount,
  collectMaxAmount,
  collectLoan,
  collectClient,
  setCollectTarget,
  paymentMode,
  setPaymentMode,
  denoms,
  setDenoms,
  denomTotal,
  upiTxnId,
  setUpiTxnId,
  agentAck,
  setAgentAck,
  handleCollectionSubmit,
  npTarget,
  npLoan,
  npClient,
  setNpTarget,
  npReason,
  setNpReason,
  npFollowUp,
  setNpFollowUp,
  npRemarks,
  setNpRemarks,
  handleNonPaymentSubmit,
  respondQuery,
  setRespondQueryId,
  agRespText,
  setAgRespText,
  agRespPlan,
  setAgRespPlan,
  handleRespondQuerySubmit,
  showAddSectorModal,
  setShowAddSectorModal,
  newSecName,
  setNewSecName,
  newSecLocality,
  setNewSecLocality,
  newSecAgent,
  setNewSecAgent,
  handleNewSectorSubmit,
}) {
  return (
    <>
      {collectLoan && (
        <div
          id="collectModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setCollectTarget(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full border border-[#B6C9B2] overflow-hidden my-4 sm:my-6 max-h-[92vh] flex flex-col">
            <div className="bg-[#202C24] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold truncate">Record Weekly EMI Collection</h3>
                <p className="text-xs sm:text-sm text-[#B6C9B2] truncate">{collectClient?.name} · Week {collectTarget.weekNumber}</p>
              </div>
              <button type="button" onClick={() => setCollectTarget(null)} aria-label="Close modal" className="text-[#B6C9B2] hover:text-white text-lg min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer shrink-0">✕</button>
            </div>

            <form onSubmit={handleCollectionSubmit} className="p-4 sm:p-6 space-y-4 text-sm overflow-y-auto flex-1">
              <div className="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-2.5">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="min-w-0">
                    <p className="text-[#496B50] font-semibold">Amount Due (Week {collectTarget.weekNumber}):</p>
                    <p className="text-xs text-[#496B50]">
                      Weekly EMI: ₹{collectLoan.weeklyEmi} · Max Collectible: ₹{collectMaxAmount}
                    </p>
                  </div>
                  <p className="text-xl sm:text-2xl font-semibold text-[#202C24] tabular-nums">₹{collectAmount}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Amount Paying Now (Partial Allowed)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={collectMaxAmount}
                    required
                    value={collectAmount}
                    onChange={e => setCollectAmount(Math.min(collectMaxAmount, Math.max(0, Number(e.target.value || 0))))}
                    className="w-full bg-white border border-[#B6C9B2] rounded-lg px-3 py-2 font-bold text-[#202C24] tabular-nums"
                  />
                  {collectAmount > 0 && collectAmount < collectMaxAmount && (
                    <p className="text-xs text-[#B93822] font-medium mt-1 tabular-nums">
                      Partial payment: ₹{(collectMaxAmount - collectAmount).toLocaleString('en-IN')} will remain overdue on Week {collectTarget.weekNumber}.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1.5">Payment Mode:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <label className="flex items-center gap-2 p-3 min-h-[44px] border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
                    <input
                      type="radio"
                      name="paymentMode"
                      value="Cash"
                      checked={paymentMode === 'Cash'}
                      onChange={() => setPaymentMode('Cash')}
                      className="text-[#496B50]"
                    />
                    <span className="font-bold text-[#202C24]">Physical Cash</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 min-h-[44px] border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
                    <input
                      type="radio"
                      name="paymentMode"
                      value="UPI"
                      checked={paymentMode === 'UPI'}
                      onChange={() => setPaymentMode('UPI')}
                      className="text-[#496B50]"
                    />
                    <span className="font-bold text-[#202C24]">UPI / NetBanking</span>
                  </label>
                </div>
              </div>

              {paymentMode === 'Cash' ? (
                <div className="p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#202C24]">Cash Denomination Breakdown:</span>
                    <span
                      className={`px-2 py-0.5 rounded tabular-nums font-bold text-sm ${
                        denomTotal === collectLoan.weeklyEmi ? 'bg-[#E8EFE5] text-[#496B50]' : 'bg-[#B6C9B2]/50 text-[#496B50]'
                      }`}
                    >
                      Total: ₹{denomTotal}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-sm">
                    {[500, 200, 100, 50, 20, 10, 'coins'].map(d => (
                      <div key={d}>
                        <label className="block text-xs font-bold text-[#496B50] uppercase mb-0.5">₹{d}</label>
                        <input
                          type="number"
                          min="0"
                          value={denoms[d] ?? 0}
                          onChange={e => setDenoms(prev => ({ ...prev, [d]: Number(e.target.value || 0) }))}
                          className="w-full bg-white border border-[#B6C9B2] rounded-lg p-1.5 text-center font-bold text-[#202C24] text-sm focus:ring-1 focus:ring-[#496B50]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-2">
                  <label className="block text-sm font-bold text-[#202C24]">UPI Transaction Reference ID (UTR / RRN):</label>
                  <input
                    type="text"
                    value={upiTxnId}
                    onChange={e => setUpiTxnId(e.target.value)}
                    className="w-full bg-white border border-[#B6C9B2] rounded-lg p-2 tabular-nums text-[#202C24] text-sm"
                  />
                </div>
              )}

              <div className="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2]">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={agentAck}
                    onChange={e => setAgentAck(e.target.checked)}
                    className="mt-0.5 text-[#496B50] rounded"
                  />
                  <span className="text-sm text-[#202C24] font-medium">
                    <strong>
                      I hereby confirm that I have physically met the borrower and collected the weekly EMI instalment in full compliance with field operational guidelines.
                    </strong>
                  </span>
                </label>
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setCollectTarget(null)}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[42px] justify-center px-5 py-2.5 bg-[#496B50] text-white rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer">
                  <span>✓ Confirm Collection</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {npLoan && (
        <div
          id="nonPaymentModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setNpTarget(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] overflow-hidden my-4 sm:my-6 max-h-[92vh] flex flex-col">
            <div className="bg-[#202C24] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold">Record Client Non-Payment</h3>
              <button type="button" onClick={() => setNpTarget(null)} aria-label="Close modal" className="text-[#B6C9B2] hover:text-white min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleNonPaymentSubmit} className="p-4 sm:p-6 space-y-4 text-sm overflow-y-auto flex-1">
              <p className="text-[#496B50]">
                Client: <strong className="text-[#202C24]">{npClient?.name}</strong> (Week {npTarget.weekNumber} - ₹{npLoan.weeklyEmi})
              </p>

              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Primary Reason for Non-Payment:</label>
                <select
                  required
                  value={npReason}
                  onChange={e => setNpReason(e.target.value)}
                  className="w-full min-h-[40px] bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm text-[#202C24]"
                >
                  <option value="Family emergency / unexpected expense">Family emergency / unexpected expense</option>
                  <option value="Business revenue / cash collection delayed">Business revenue / cash collection delayed</option>
                  <option value="Client out of town / island temporary transit">Client out of town / island temporary transit</option>
                  <option value="Medical expense / illness in household">Medical expense / illness in household</option>
                  <option value="Other personal financial constraint">Other personal financial constraint</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Next Follow-up Visit Date:</label>
                <input
                  type="date"
                  required
                  value={npFollowUp}
                  onChange={e => setNpFollowUp(e.target.value)}
                  className="w-full min-h-[40px] bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm text-[#202C24]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Field Collection Notes:</label>
                <textarea
                  rows={2}
                  value={npRemarks}
                  onChange={e => setNpRemarks(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm text-[#202C24]"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3">
                <button type="button" onClick={() => setNpTarget(null)} className="w-full sm:w-auto min-h-[42px] px-4 py-2 border rounded-xl text-[#496B50] font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 bg-[#B93822] text-white rounded-xl font-bold cursor-pointer">
                  Record Missed EMI &amp; Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {respondQuery && (
        <div
          id="agentRespondModal"
          onClick={e => { if (e.target === e.currentTarget) setRespondQueryId(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center gap-2 pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-base font-semibold text-[#202C24] min-w-0 truncate">Respond to Query · {respondQuery.borrowerName}</h3>
              <button type="button" onClick={() => setRespondQueryId(null)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer shrink-0">✕</button>
            </div>
            <form onSubmit={handleRespondQuerySubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Written Response</label>
                <textarea
                  required
                  rows={3}
                  value={agRespText}
                  onChange={e => setAgRespText(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="Explain reason and follow-up details..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Action Plan</label>
                <input
                  type="text"
                  required
                  value={agRespPlan}
                  onChange={e => setAgRespPlan(e.target.value)}
                  className="w-full min-h-[40px] bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="e.g. Home visit & promise-to-pay date"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRespondQueryId(null)} className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
                  Submit Response
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddSectorModal && (
        <div
          id="addSectorModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setShowAddSectorModal(false); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Centre</h3>
              <button type="button" onClick={() => setShowAddSectorModal(false)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleNewSectorSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Centre Name</label>
                <input
                  type="text"
                  required
                  value={newSecName}
                  onChange={e => setNewSecName(e.target.value)}
                  placeholder="e.g. Olaikuda Beach Village"
                  className="w-full min-h-[40px] bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Locality Description</label>
                <input
                  type="text"
                  value={newSecLocality}
                  onChange={e => setNewSecLocality(e.target.value)}
                  placeholder="e.g. North East Coastline"
                  className="w-full min-h-[40px] bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Default Field Agent</label>
                <select
                  value={newSecAgent}
                  onChange={e => setNewSecAgent(e.target.value)}
                  className="w-full min-h-[40px] bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                >
                  {state.agents
                    .filter(a => a.status === 'Active')
                    .map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.id})</option>
                    ))}
                </select>
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setShowAddSectorModal(false)} className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[40px] px-5 py-2 bg-[#202C24] text-white rounded-xl font-bold cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
