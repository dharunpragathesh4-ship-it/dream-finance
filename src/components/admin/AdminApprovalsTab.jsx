import React from 'react';
import { formatShortDate } from '../../utils/formatters.js';

export default function AdminApprovalsTab({
  pending,
  disbModes,
  setDisbModes,
  onAccept,
  onApprove,
  onReject,
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#202C24]">Loan Request Approvals Queue</h3>
        </div>
        <span className="text-sm font-bold text-[#496B50] bg-[#E8EFE5] px-3 py-1.5 rounded-xl border border-[#B6C9B2]">
          Queue: {pending.length}
        </span>
      </div>

      {pending.length === 0 ? (
        <div className="bg-white rounded-[12px] p-12 text-center border border-[#B6C9B2] text-[#496B50] text-sm">
          <div className="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="font-bold text-[#202C24] text-base">All Loan Applications Reviewed!</p>
          <p className="mt-1">No pending applications in queue right now. You can test submitting a new application from the Collection Agent portal.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map(req => {
            const residenceText = String(req.checklist?.residenceStability || 'Verified')
              .replace(/^Confirmed\s*\(([^)]+)\)$/i, '$1');
            const houseText = String(req.checklist?.houseOwnership || 'Verified')
              .replace(/Own Ancestral Fisherman House/i, 'Own House')
              .replace(/Own Residence/i, 'Own House');
            const incomeText = String(req.checklist?.householdIncome || '₹16,000 / mo')
              .replace(/\/\s*month/i, '/ mo');
            const referencesText = String(req.checklist?.communityReferences || 'Community verified')
              .replace(/\b\d+\.\s*/g, '')
              .replace(/\b(Thiru|Smt|Shri)\.\s*/gi, '')
              .replace(/\s*\([^)]*\)/g, '')
              .trim();
            const noteText = String(req.inPersonVisit?.agentRecommendation || 'Recommended for approval.')
              .replace(/Client has steady daily custom tailoring income\. High community goodwill\. Highly recommended for Cycle A\./i, 'Steady daily tailoring income; recommended for Cycle A.')
              .replace(/Good turnover, seeking capital for purchasing additional ice boxes for peak sardine season\. Suitable for Cycle B\./i, 'Seeking capital for ice boxes in sardine season; suitable for Cycle B.');

            return (
              <div key={req.id} className="bg-white rounded-[16px] border border-[#B6C9B2] overflow-hidden text-[#496B50]">
                <div className="px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-black">{req.clientName}</h4>
                    <p className="text-sm font-medium text-[#496B50] tabular-nums mt-0.5">
                      {req.cycleName.replace(/\s*\([^)]*\)/g, '')}: ₹{Number(req.principal).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-sm font-bold text-black">Credit Score</div>
                    <div className="flex sm:justify-end items-baseline gap-2 mt-0.5">
                      <span className="text-lg font-semibold text-[#496B50] tabular-nums">{req.checklist?.creditScore || 780} / 900</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E8EFE5]">
                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div className="text-sm font-semibold text-[#496B50]">Field Assessment</div>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Residence</dt>
                        <dd className="text-[#496B50] font-medium text-right">{residenceText}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">House</dt>
                        <dd className="text-[#496B50] font-medium text-right">{houseText}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Income</dt>
                        <dd className="text-[#496B50] font-medium tabular-nums text-right">{incomeText}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">References</dt>
                        <dd className="text-[#496B50] font-medium text-right">{referencesText}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Center</dt>
                        <dd className="text-[#496B50] font-medium text-right">
                          {req.sectorName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Referral Agent</dt>
                        <dd className="text-[#496B50] font-medium text-right">{req.agentName}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div className="text-sm font-semibold text-[#496B50]">
                      Verification &amp; Field Visit
                    </div>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Verification Status</dt>
                        <dd className="text-[#496B50] font-semibold text-right">
                          {req.kycVerification?.documentStatus && !req.kycVerification.documentStatus.includes('Online')
                            ? req.kycVerification.documentStatus
                            : 'Verified (Offline)'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-black font-bold shrink-0">Visit Date</dt>
                        <dd className="text-[#496B50] font-medium tabular-nums">
                          {formatShortDate(req.inPersonVisit?.visitDate || '2026-11-24')}
                        </dd>
                      </div>
                      <div className="pt-2 md:pt-12">
                        <dt className="text-black font-bold">Field Note</dt>
                        <dd className="text-[#496B50] leading-relaxed mt-0.5">{noteText}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3.5 border-t border-[#E8EFE5] flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
                  {req.status === 'Pending Admin Verification' ? (
                    <>
                      <div className="text-xs text-[#202C24] space-y-0.5 flex-1 min-w-0">
                        <div className="font-semibold text-[#496B50]">
                          Agent Verification Received · Mode: {req.disbursementMode} · Date: {formatShortDate(req.agentDisbursedDate)}
                        </div>
                        <div className="text-[#496B50]">{req.disbursementVerificationMessage}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApprove(req.id)}
                        className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-sm font-semibold rounded-[8px] tabular-nums cursor-pointer"
                      >
                        Disbursed
                      </button>
                    </>
                  ) : req.status === 'Awaiting Agent Disbursement' ? (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-[#496B50]">
                      <span>
                        Accepted · Mode: <strong className="text-[#202C24]">{req.disbursementMode}</strong>
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#E8EFE5] text-[#496B50] font-medium">
                        Awaiting Agent Disbursement
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 text-sm w-full sm:w-auto">
                        <label htmlFor={`disbMode_${req.id}`} className="text-[#496B50] font-medium shrink-0">Disbursement Mode:</label>
                        <select
                          id={`disbMode_${req.id}`}
                          value={disbModes[req.id] || 'Direct Bank Transfer (NEFT)'}
                          onChange={e => setDisbModes(prev => ({ ...prev, [req.id]: e.target.value }))}
                          className="w-full sm:w-auto min-h-[40px] bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 font-medium text-[#496B50]"
                        >
                          <option value="Direct Bank Transfer (NEFT)">Direct Bank Transfer (NEFT)</option>
                          <option value="Branch Cash Counter">Branch Cash Counter</option>
                          <option value="UPI Direct Payout">UPI Direct Payout</option>
                        </select>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => onReject(req.id)}
                          className="min-h-[40px] px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#B93822] text-sm font-semibold rounded-[8px] cursor-pointer"
                        >
                          Reject Application
                        </button>
                        <button
                          type="button"
                          onClick={() => onAccept(req.id)}
                          className="min-h-[40px] px-3.5 py-2 bg-[#496B50] text-white text-sm font-semibold rounded-[8px] tabular-nums cursor-pointer"
                        >
                          Accept &amp; Send to Agent
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
