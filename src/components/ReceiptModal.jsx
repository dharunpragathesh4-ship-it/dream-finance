import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';

export function ReceiptModal() {
  const { state, receiptModalNumber, closeReceiptModal } = useApp();

  useEffect(() => {
    if (!receiptModalNumber) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') closeReceiptModal();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [receiptModalNumber, closeReceiptModal]);

  if (!receiptModalNumber) return null;

  const receipt = state.receipts.find(r => r.receiptNumber === receiptModalNumber);
  if (!receipt) return null;

  const openWhatsAppAck = () => {
    const message = `*DREAM FINANCE MICRO-CREDIT CO. - RAMESWARAM*
Hello ${receipt.clientName},
Your weekly EMI payment has been successfully recorded.

*Receipt No:* ${receipt.receiptNumber}
*Amount Received:* ₹${receipt.amount}
*Principal:* ₹${receipt.principalPart} | *Interest:* ₹${receipt.interestPart}
*Date:* ${receipt.paymentDate}
*Mode:* ${receipt.mode} (Ref: ${receipt.referenceId})
*Collecting Agent:* ${receipt.agentName}

Thank you for your prompt payment!
_Dream Finance, Rameswaram Branch_`;

    const cleanPhone = (receipt.clientMobile || '9876543210').replace(/[^0-9]/g, '');
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const denomEntries = receipt.denominations
    ? Object.entries(receipt.denominations).filter(([, count]) => Number(count) > 0)
    : [];

  return (
    <div
      id="receiptModalBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receiptModalTitle"
      onClick={(e) => { if (e.target === e.currentTarget) closeReceiptModal(); }}
      className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn"
    >
      <div className="bg-white rounded-2xl max-w-xl w-full border border-[#B6C9B2] overflow-hidden transform transition-all my-4 sm:my-8 max-h-[92vh] flex flex-col">
        <div className="no-print bg-[#202C24] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-2 border-b border-[#496B50]/40 shrink-0">
          <span id="receiptModalTitle" className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#E8EFE5] flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#B6C9B2] shrink-0" aria-hidden="true" />
            <span className="truncate">Repayment Receipt</span>
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] px-3 py-1.5 bg-[#496B50] text-white text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={closeReceiptModal}
              className="min-w-[36px] min-h-[36px] p-1.5 text-[#B6C9B2] hover:text-white rounded-md inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <div id="printableReceiptArea" className="p-4 sm:p-6 md:p-8 bg-white text-slate-800 overflow-y-auto flex-1">
          <div className="text-center pb-4 border-b-2 border-dashed border-slate-300">
            <img src="assets/logo.png" alt="Dream Finance Logo" className="w-16 h-16 sm:w-20 sm:h-20 mx-auto object-contain mb-2.5" />
            <h2 className="text-base sm:text-xl font-semibold text-slate-900 tracking-tight">DREAM FINANCE MICRO-CREDIT CO.</h2>
            <p className="text-xs text-slate-500 font-medium">Rameswaram Island Branch • Microfinance Repayment Acknowledgement</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Reg No: TN-RMS-MFI-2023-8941 | 14/B, Railway Feeder Road, Rameswaram</p>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 py-3 border-b border-slate-200 text-xs">
            <div>
              <span className="text-slate-400">Receipt No:</span>
              <span className="tabular-nums font-bold text-cyan-950 text-sm ml-1">{receipt.receiptNumber}</span>
            </div>
            <div className="sm:text-right">
              <span className="text-slate-400">Date &amp; Time:</span>
              <span className="font-medium text-slate-700 ml-1">{receipt.paymentDate}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
            <div className="space-y-1">
              <p className="text-slate-400 font-medium">Borrower Name</p>
              <p className="text-sm font-bold text-slate-900">{receipt.clientName}</p>
              <p className="text-slate-600">ID: <span className="tabular-nums">{receipt.clientId}</span></p>
              <p className="text-slate-600">Mobile: +91 {receipt.clientMobile}</p>
              <p className="text-slate-600">Centre: <span className="font-semibold text-slate-800">{receipt.sectorName}</span></p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-slate-400 font-medium">Loan Account ID</p>
              <p className="text-sm font-bold text-slate-900">{receipt.loanId}</p>
              <p className="text-slate-600">Instalment: <span className="font-bold text-cyan-900">Week {receipt.weekNumber}</span></p>
              <p className="text-slate-600">Payment Mode: <span className="font-bold uppercase text-emerald-700">{receipt.mode}</span></p>
              <p className="text-slate-600 break-all sm:break-normal">Ref / Txn ID: <span className="tabular-nums font-medium">{receipt.referenceId}</span></p>
            </div>
          </div>

          <div className="py-4 border-b border-slate-200">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <th className="text-left pb-2">Actions</th>
                  <th className="text-right pb-2">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                <tr>
                  <td className="py-2 text-slate-700">Principal Component</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">₹{receipt.principalPart}.00</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-700">Interest Component</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">₹{receipt.interestPart}.00</td>
                </tr>
                <tr className="bg-cyan-50/50 font-bold text-sm">
                  <td className="py-2.5 px-2 text-cyan-950">Amount Received</td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-cyan-950 text-base">₹{receipt.amount}.00</td>
                </tr>
              </tbody>
            </table>

            {denomEntries.length > 0 && (
              <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs">
                <p className="font-bold text-amber-900 mb-1.5 flex items-center gap-1">
                  <span>Cash Denomination Breakdown:</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-gray-700">
                  {denomEntries.map(([denom, count]) => (
                    <div key={denom} className="bg-white px-2 py-1 rounded border border-amber-200 tabular-nums">
                      ₹{denom} × <span className="font-semibold">{count}</span> = ₹{Number(denom) * Number(count)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-5 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-4 text-xs">
            <div className="text-center">
              <div className="h-10 flex items-center justify-center">
                <div className="w-20 h-8 border border-emerald-600 rounded-full flex items-center justify-center text-[10px] text-emerald-700 font-bold rotate-[-6deg] uppercase tracking-wider bg-emerald-50">
                  ✓ VERIFIED
                </div>
              </div>
              <p className="text-[11px] font-semibold text-slate-700 mt-1">{receipt.agentName}</p>
              <p className="text-[10px] text-slate-400">Collecting Field Agent</p>
            </div>

            <div className="text-center sm:text-right">
              <div className="text-[10px] text-slate-400 space-y-0.5">
                <p>Zero Additional Service Fee Charged • Official System Generated Voucher</p>
                <p className="text-emerald-600 font-semibold">● WhatsApp Ack: {receipt.whatsappStatus || 'Sent'}</p>
                <p className="tabular-nums text-[9px] text-slate-400">HASH: {btoa(receipt.receiptNumber + receipt.amount).substring(0, 16)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="no-print bg-slate-50 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={openWhatsAppAck}
            className="w-full sm:w-auto min-h-[40px] justify-center px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
            </svg>
            Share Receipt on WhatsApp
          </button>
          <button
            type="button"
            onClick={closeReceiptModal}
            className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClosureModal() {
  const { state, closureModalLoanId, closeClosureModal } = useApp();

  useEffect(() => {
    if (!closureModalLoanId) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') closeClosureModal();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [closureModalLoanId, closeClosureModal]);

  if (!closureModalLoanId) return null;

  const loan = state.loans.find(l => l.id === closureModalLoanId);
  if (!loan) return null;

  return (
    <div
      id="closureModalBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="closureModalTitle"
      onClick={(e) => { if (e.target === e.currentTarget) closeClosureModal(); }}
      className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn"
    >
      <div className="bg-white rounded-2xl max-w-xl w-full border border-[#B6C9B2] overflow-hidden my-4 sm:my-8 max-h-[92vh] flex flex-col">
        <div className="no-print bg-[#202C24] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-2 border-b border-[#496B50]/40 shrink-0">
          <span id="closureModalTitle" className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#E8EFE5] truncate">
            Loan Clearance Certificate (NOC)
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] px-3 py-1.5 bg-[#496B50] text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              Print Certificate
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={closeClosureModal}
              className="min-w-[36px] min-h-[36px] p-1.5 text-[#B6C9B2] hover:text-white rounded-md inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
        <div className="p-4 sm:p-8 bg-white text-[#202C24] border-4 border-double border-[#B6C9B2] m-3 sm:m-4 rounded-lg">
          <div className="text-center space-y-1 pb-4 border-b border-[#B6C9B2]">
            <img src="assets/logo.png" alt="Dream Finance Logo" className="w-16 h-16 sm:w-20 sm:h-20 mx-auto object-contain mb-2" />
            <h2 className="text-base sm:text-xl font-bold text-[#202C24] uppercase tracking-wider sm:tracking-widest">DREAM FINANCE MICRO-CREDIT CO.</h2>
            <p className="text-xs text-[#496B50] font-semibold">Certificate of Full Repayment &amp; No Due Certificate (NOC)</p>
            <p className="text-[10px] text-[#496B50] tabular-nums">
              Certificate No: <span className="font-semibold text-[#202C24]">{loan.closureCertificateNo || 'DFC-CLS-2026-0044'}</span>
            </p>
          </div>

          <div className="py-5 sm:py-6 text-xs text-[#202C24] leading-relaxed text-center space-y-3">
            <p>This is to certify that the borrower:</p>
            <p className="text-base font-bold text-[#202C24] uppercase tracking-wide">{loan.clientName}</p>
            <p className="tabular-nums">
              Borrower ID: <span className="font-semibold">{loan.clientId}</span> · Centre: <span className="font-semibold">{loan.sectorId}</span>
            </p>
            <div className="bg-[#E8EFE5] border border-[#B6C9B2] p-3 rounded-lg max-w-md mx-auto my-3 text-[#202C24] tabular-nums">
              <p className="font-bold">LOAN ACCOUNT SETTLED IN FULL</p>
              <p className="text-[11px] mt-0.5">Loan ID: <span>{loan.id}</span> · {loan.cycleName.replace(' (Micro-Support)', '')}</p>
              <p className="text-[11px]">
                Total Principal Repaid: ₹{Number(loan.principal).toLocaleString('en-IN')} · Total Interest Paid: ₹{Number(loan.interest).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] font-bold text-[#496B50] mt-1">Outstanding Balance: ₹0.00 (Zero Due)</p>
            </div>
            <p className="text-[11px] text-[#496B50]">
              The borrower has completed all weekly EMI instalments with exemplary credit discipline. The borrower is eligible for immediate graduation to higher credit cycles (Cycle B / Cycle C).
            </p>
          </div>

          <div className="pt-5 sm:pt-6 border-t border-[#B6C9B2] flex flex-col sm:flex-row justify-between items-center sm:items-end gap-4 text-xs">
            <div className="text-center">
              <p className="font-bold text-[#202C24]">Rameswaram Branch</p>
              <p className="text-[10px] text-[#496B50]">Branch Seal &amp; Authorized Signatory</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#496B50] flex items-center justify-center p-1 bg-white mx-auto">
                <img src="assets/logo.png" alt="Official Seal" className="w-12 h-12 object-contain opacity-90" />
              </div>
              <p className="text-[9px] font-bold text-[#496B50] uppercase mt-1">OFFICIAL SEAL</p>
            </div>
            <div className="text-center sm:text-right">
              <p className="font-bold text-[#202C24]">Managing Director</p>
              <p className="text-[10px] text-[#496B50]">Dream Finance System</p>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
