import React from 'react';

export default function AdminModals({
  state,
  followUpTarget,
  setFollowUpTarget,
  fuType,
  setFuType,
  fuReason,
  setFuReason,
  fuOutcome,
  setFuOutcome,
  submitFollowUp,
  raiseQueryReport,
  setRaiseQueryAgentId,
  qryBorrowerValue,
  setQryBorrowerValue,
  qryIssue,
  setQryIssue,
  qryDeadlineDays,
  setQryDeadlineDays,
  submitRaiseQuery,
  updateQueryItem,
  setUpdateQueryId,
  uqResponse,
  setUqResponse,
  uqPlan,
  setUqPlan,
  uqRemark,
  setUqRemark,
  uqStatus,
  setUqStatus,
  submitUpdateQuery,
  showAddAgentModal,
  setShowAddAgentModal,
  newAgentName,
  setNewAgentName,
  newAgentMobile,
  setNewAgentMobile,
  newAgentPassword,
  setNewAgentPassword,
  newAgentSectors,
  setNewAgentSectors,
  submitNewAgent,
  showAddSectorModal,
  setShowAddSectorModal,
  newSecName,
  setNewSecName,
  newSecLocality,
  setNewSecLocality,
  newSecAgent,
  setNewSecAgent,
  submitNewSector,
  showAddCycleModal,
  setShowAddCycleModal,
  newCycName,
  setNewCycName,
  newCycP,
  setNewCycP,
  newCycI,
  setNewCycI,
  newCycW,
  setNewCycW,
  newCycWeeklyEmi,
  setNewCycWeeklyEmi,
  newCycDesc,
  setNewCycDesc,
  submitNewCycle,
}) {
  return (
    <>
      {followUpTarget && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setFollowUpTarget(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center gap-2 pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-base font-semibold text-[#202C24] min-w-0 truncate">Log Follow-Up · {followUpTarget.borrowerName}</h3>
              <button type="button" onClick={() => setFollowUpTarget(null)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer shrink-0">✕</button>
            </div>
            <form onSubmit={submitFollowUp} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Follow-Up Type</label>
                <select value={fuType} onChange={e => setFuType(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  <option value="Call">Phone Call</option>
                  <option value="Home Visit">Home Visit</option>
                  <option value="Promise to Pay">Promise to Pay</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Reason Code</label>
                <select value={fuReason} onChange={e => setFuReason(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  <option value="None">None / On Track</option>
                  <option value="Medical">Medical</option>
                  <option value="Flood">Flood / Weather</option>
                  <option value="Job Loss">Job Loss</option>
                  <option value="Wilful Default">Wilful Default</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Outcome / Notes</label>
                <textarea
                  required
                  rows={3}
                  value={fuOutcome}
                  onChange={e => setFuOutcome(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="Record call/visit outcome and promise-to-pay date..."
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFollowUpTarget(null)} className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
                  Save Follow-Up
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {raiseQueryReport && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setRaiseQueryAgentId(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center gap-2 pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-base font-semibold text-[#202C24] min-w-0 truncate">Raise Formal Query · {raiseQueryReport.agent.name}</h3>
              <button type="button" onClick={() => setRaiseQueryAgentId(null)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer shrink-0">✕</button>
            </div>
            <form onSubmit={submitRaiseQuery} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Borrower &amp; Loan</label>
                <select
                  value={qryBorrowerValue}
                  onChange={e => setQryBorrowerValue(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                >
                  {raiseQueryReport.borrowerRows.map(r => (
                    <option key={r.clientId} value={`${r.clientId}|${r.loanId}|${r.borrowerName}`}>
                      {r.borrowerName} ({r.loanId} · {r.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Issue Details</label>
                <textarea
                  required
                  rows={3}
                  value={qryIssue}
                  onChange={e => setQryIssue(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="Specify missed EMIs, days overdue, and amount..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Response Deadline (Working Days)</label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={qryDeadlineDays}
                  onChange={e => setQryDeadlineDays(Number(e.target.value || 3))}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2 tabular-nums"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRaiseQueryAgentId(null)} className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#202C24] text-white rounded-[8px] font-semibold cursor-pointer">
                  Issue Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {updateQueryItem && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setUpdateQueryId(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center gap-2 pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-base font-semibold text-[#202C24] min-w-0 truncate">Query Decision · {updateQueryItem.borrowerName}</h3>
              <button type="button" onClick={() => setUpdateQueryId(null)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer shrink-0">✕</button>
            </div>
            <form onSubmit={submitUpdateQuery} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Agent&apos;s Written Response</label>
                <textarea rows={2} value={uqResponse} onChange={e => setUqResponse(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Action Plan</label>
                <input
                  type="text"
                  value={uqPlan}
                  onChange={e => setUqPlan(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="e.g. Home visit & promise-to-pay date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Admin Remark</label>
                <textarea rows={2} value={uqRemark} onChange={e => setUqRemark(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#202C24] mb-1">Decision Status</label>
                <select value={uqStatus} onChange={e => setUqStatus(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  {['Open', 'Resolved', 'Escalated'].map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button type="button" onClick={() => setUpdateQueryId(null)} className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
                  Save Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddAgentModal && (
        <div
          id="addAgentModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setShowAddAgentModal(false); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add New Agent</h3>
              <button type="button" onClick={() => setShowAddAgentModal(false)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewAgent} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Agent Full Name</label>
                <input
                  type="text"
                  required
                  value={newAgentName}
                  onChange={e => setNewAgentName(e.target.value)}
                  placeholder="e.g. Anandha Kumar"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Mobile Number (Login ID)</label>
                <input
                  type="tel"
                  required
                  value={newAgentMobile}
                  onChange={e => setNewAgentMobile(e.target.value)}
                  placeholder="10-digit phone"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={newAgentPassword}
                  onChange={e => setNewAgentPassword(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Assigned Centres</label>
                <div className="space-y-1.5 p-2 bg-[#E8EFE5]/70 rounded-xl border border-[#B6C9B2] max-h-32 overflow-y-auto">
                  {state.sectors.map(s => (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newAgentSectors.includes(s.id)}
                        onChange={e => {
                          if (e.target.checked) setNewAgentSectors(prev => [...prev, s.id]);
                          else setNewAgentSectors(prev => prev.filter(id => id !== s.id));
                        }}
                        className="text-[#496B50] rounded"
                      />
                      <span>{s.name} ({s.id})</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setShowAddAgentModal(false)} className="w-full sm:w-auto min-h-[40px] px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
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

      {showAddSectorModal && (
        <div
          id="addSectorModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setShowAddSectorModal(false); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Centre</h3>
              <button type="button" onClick={() => setShowAddSectorModal(false)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewSector} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Centre Name</label>
                <input
                  type="text"
                  required
                  value={newSecName}
                  onChange={e => setNewSecName(e.target.value)}
                  placeholder="e.g. Olaikuda Beach Village"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Locality Description</label>
                <input
                  type="text"
                  value={newSecLocality}
                  onChange={e => setNewSecLocality(e.target.value)}
                  placeholder="e.g. North East Coastline"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Default Field Agent</label>
                <select
                  value={newSecAgent}
                  onChange={e => setNewSecAgent(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                >
                  {state.agents
                    .filter(a => a.status === 'Active')
                    .map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.id})</option>
                    ))}
                </select>
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setShowAddSectorModal(false)} className="w-full sm:w-auto min-h-[40px] px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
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

      {showAddCycleModal && (
        <div
          id="addCycleModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setShowAddCycleModal(false); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-4 sm:p-6 space-y-4 text-sm max-h-[92vh] overflow-y-auto my-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Custom Cycle</h3>
              <button type="button" onClick={() => setShowAddCycleModal(false)} aria-label="Close modal" className="text-[#496B50] min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewCycle} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Cycle Name</label>
                <input
                  type="text"
                  required
                  value={newCycName}
                  onChange={e => setNewCycName(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Principal (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycP}
                    onChange={e => setNewCycP(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Interest (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newCycI}
                    onChange={e => setNewCycI(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Tenure (weeks)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycW}
                    onChange={e => setNewCycW(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">Weekly EMI (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycWeeklyEmi}
                    onChange={e => setNewCycWeeklyEmi(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newCycDesc}
                  onChange={e => setNewCycDesc(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-sm"
                />
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button type="button" onClick={() => setShowAddCycleModal(false)} className="w-full sm:w-auto min-h-[40px] px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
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
