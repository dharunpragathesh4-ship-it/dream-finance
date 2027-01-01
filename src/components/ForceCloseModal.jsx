import React, { useState } from 'react';

export default function ForceCloseModal({ loan, onClose, onConfirm }) {
  const [mode, setMode] = useState('Cash');
  const [referenceId, setReferenceId] = useState('');
  const [remarks, setRemarks] = useState('Force closed - all remaining EMIs paid in full');

  if (!loan) return null;

  const unpaidSlots = (loan.schedule || []).filter(s => s.status !== 'Paid');
  const remainingAmount = unpaidSlots.reduce((sum, s) => {
    const emiAmt = Number(s.emi ?? s.amount ?? loan.weeklyEmi ?? 0);
    const paidAmt = Number(s.paidAmount || 0);
    return sum + Math.max(0, emiAmt - paidAmt);
  }, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      loanId: loan.id || loan.loanId,
      mode,
      referenceId,
      remarks,
    });
  };

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] overflow-hidden">
        <div className="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Force Close Loan</h3>
            <p className="text-xs text-[#B6C9B2]">
              {loan.id || loan.loanId} · {loan.clientName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#B6C9B2] hover:text-white text-lg min-w-[32px] min-h-[32px] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
          <div className="p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-1.5">
            <div className="flex justify-between text-xs text-[#496B50] font-medium">
              <span>Remaining Unpaid Weeks</span>
              <span className="font-semibold text-[#202C24] tabular-nums">{unpaidSlots.length} weeks</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-[#496B50] font-semibold uppercase tracking-wider">
                Instant Settlement Amount
              </span>
              <span className="text-xl font-bold text-[#202C24] tabular-nums">
                ₹{remainingAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              Payment Mode
            </label>
            <select
              value={mode}
              onChange={e => setMode(e.target.value)}
              className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          {mode !== 'Cash' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
                Transaction Reference ID
              </label>
              <input
                type="text"
                required
                value={referenceId}
                onChange={e => setReferenceId(e.target.value)}
                placeholder="UPI / NEFT Reference"
                className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              Settlement Remarks
            </label>
            <input
              type="text"
              required
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-2 border border-[#B6C9B2] rounded-[8px] text-sm font-medium text-[#496B50] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={remainingAmount <= 0}
              className="min-h-[38px] px-5 py-2 bg-[#202C24] hover:bg-[#496B50] text-white rounded-[8px] text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              Confirm Force Close
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
