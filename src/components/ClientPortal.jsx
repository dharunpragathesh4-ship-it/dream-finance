import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext.jsx';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : dateStr;
}

function formatLongDate(dateStr) {
  if (!dateStr) return '';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = parseInt(match[3], 10);
  const month = months[parseInt(match[2], 10) - 1] || match[2];
  return `${day} ${month} ${match[1]}`;
}

function formatShortYearDate(dateStr) {
  if (!dateStr) return '';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = parseInt(match[3], 10);
  const month = months[parseInt(match[2], 10) - 1] || match[2];
  return `${day} ${month} ${match[1].slice(-2)}`;
}

function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export default function ClientPortal() {
  const { state, clientSubTab, openReceiptModal, openClosureModal } = useApp();
  const [currentClientId] = useState(() => state.clients?.[0]?.id || 'CLI-001');
  const [paidWeeksExpanded, setPaidWeeksExpanded] = useState(false);
  const [ledgerLoanId, setLedgerLoanId] = useState(null);

  const ringFillRef = useRef(null);
  const ringPctRef = useRef(null);

  const client = state.clients.find(c => c.id === currentClientId) || state.clients[0];
  const activeLoan = state.loans.find(l => l.id === client.activeLoanId && l.status === 'Active');
  const closedLoans = state.loans.filter(l => l.clientId === client.id && l.status === 'Closed');
  const sector = state.sectors.find(s => s.id === client.sectorId) || { name: '—' };

  const getDueStatusBadge = (dueDateStr) => {
    const match = String(dueDateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return { text: 'On track', variant: 'success' };
    const due = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((due - today) / 86400000);
    if (diffDays < 0) {
      return { text: `Overdue since ${formatShortYearDate(dueDateStr)}`, variant: 'danger' };
    }
    if (diffDays <= 7) {
      const unit = diffDays === 1 ? 'day' : 'days';
      return { text: `Due in ${diffDays} ${unit}`, variant: 'warning' };
    }
    return { text: 'On track', variant: 'success' };
  };

  useEffect(() => {
    if (clientSubTab !== 'active' || !activeLoan) return;
    const fillEl = ringFillRef.current;
    const pctEl = ringPctRef.current;
    if (!fillEl || !pctEl) return;

    const targetPct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
    const circumference = 2 * Math.PI * 48;
    const targetOffset = circumference * (1 - targetPct / 100);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fillEl.style.strokeDashoffset = targetOffset.toFixed(2);
      pctEl.textContent = `${targetPct}%`;
      return;
    }

    let rafId = 0;
    const duration = 2200;
    let lastVal = -1;

    rafId = requestAnimationFrame(() => {
      rafId = requestAnimationFrame(() => {
        const startTime = performance.now();
        fillEl.style.strokeDashoffset = targetOffset.toFixed(2);
        const tick = (now) => {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 2.6);
          const current = Math.round(targetPct * eased);
          if (current !== lastVal) {
            lastVal = current;
            if (ringPctRef.current) ringPctRef.current.textContent = `${current}%`;
          }
          if (progress < 1) {
            rafId = requestAnimationFrame(tick);
          } else if (ringPctRef.current) {
            ringPctRef.current.textContent = `${targetPct}%`;
          }
        };
        rafId = requestAnimationFrame(tick);
      });
    });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [clientSubTab, activeLoan?.id, activeLoan?.totalPaidWeeks, activeLoan?.tenureWeeks]);

  useEffect(() => {
    if (!ledgerLoanId) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') setLedgerLoanId(null);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [ledgerLoanId]);

  const downloadClosedLoanLedger = (loan) => {
    const rows = [
      ['Instalment', 'Due Date', 'Weekly EMI', 'Principal', 'Interest', 'Mode', 'Paid Date', 'Status'],
      ...loan.schedule.map(inst => [
        `W${inst.week}`,
        formatDate(inst.dueDate),
        inst.emi,
        inst.principal,
        inst.interest,
        inst.mode || 'Cash',
        inst.paidDate ? formatDate(inst.paidDate) : 'Paid on time',
        inst.status || 'Paid'
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${loan.id}_repayment_ledger.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const borrowerCard = (
    <section aria-label="Borrower profile" className="bg-white p-4 md:px-6 md:py-4 rounded-[20px] border border-[#B6C9B2] flex flex-col gap-3.5">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-[12px] bg-[#202C24] text-white flex items-center justify-center font-semibold text-sm shrink-0">
          {client.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#202C24] truncate">{client.name}</h2>
          {client.occupation && <p className="text-xs text-[#496B50] mt-0.5 truncate">{client.occupation}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-6 gap-y-2.5 text-xs tabular-nums border-t pt-3 border-[#E8EFE5]">
        <div className="min-w-0">
          <span className="block text-[10px] uppercase tracking-wider text-[#496B50] font-medium">Centre</span>
          <strong className="text-[#202C24] font-semibold break-words">{sector.name}</strong>
        </div>
        {client.mobile && (
          <div className="min-w-0 sm:border-l sm:border-[#E8EFE5] sm:pl-6">
            <span className="block text-[10px] uppercase tracking-wider text-[#496B50] font-medium">Mobile</span>
            <strong className="text-[#202C24] font-semibold font-mono break-all sm:break-normal">+91 {client.mobile}</strong>
          </div>
        )}
        {activeLoan?.agentName && (
          <div className="col-span-2 sm:col-span-1 min-w-0 sm:border-l sm:border-[#E8EFE5] sm:pl-6">
            <span className="block text-[10px] uppercase tracking-wider text-[#496B50] font-medium">Assigned Field Agent</span>
            <strong className="text-[#202C24] font-semibold">{activeLoan.agentName}</strong>
          </div>
        )}
      </div>
    </section>
  );

  const renderScheduleRow = (inst) => {
    let rowClass = 'hover:bg-[#F4F7F2]/80 transition-colors';
    let actionEl = <span className="text-[#496B50]/60 text-[11px]">—</span>;

    if (inst.status === 'Paid') {
      actionEl = (
        <button
          type="button"
          onClick={() => openReceiptModal(inst.receiptNo)}
          className="px-2.5 py-1 bg-[#E8EFE5] text-[#202C24] hover:bg-[#202C24] hover:text-white hover:border-[#202C24] rounded-[8px] text-[11px] font-semibold transition-colors border border-[#B6C9B2] inline-flex items-center whitespace-nowrap cursor-pointer"
        >
          <span>Slip</span>
        </button>
      );
    } else if (inst.status === 'Due Today') {
      rowClass = 'bg-[#F8FAF7] hover:bg-[#E8EFE5]/60 transition-colors';
      actionEl = <span className="text-[#496B50] text-[11px] font-medium">Awaiting Agent</span>;
    } else if (inst.status === 'Missed') {
      rowClass = 'bg-[#FDF6F4] hover:bg-[#FCECE8]/80 transition-colors';
      actionEl = <span className="text-[#B93822] text-[11px] font-semibold">Missed Payment</span>;
    }

    return (
      <tr key={inst.week} className={rowClass}>
        <td className="py-2.5 pl-5 md:pl-6 pr-2.5 font-semibold text-[#202C24] font-mono">W{inst.week}</td>
        <td className="py-2.5 px-2.5 font-semibold text-[#202C24] whitespace-nowrap">{formatDate(inst.dueDate)}</td>
        <td className="py-2.5 px-2.5 text-[#496B50] text-right whitespace-nowrap">{formatCurrency(inst.principal)}</td>
        <td className="py-2.5 px-2.5 text-[#496B50] text-right whitespace-nowrap">{formatCurrency(inst.interest)}</td>
        <td className="py-2.5 px-2.5 font-semibold text-[#202C24] text-right whitespace-nowrap">{formatCurrency(inst.emi)}</td>
        <td className="py-2.5 px-2.5 text-[11px] text-[#496B50]">
          {inst.status === 'Paid' ? (
            <>
              <span className="text-[#202C24] font-medium">{inst.mode}</span>
              <span className="text-[#496B50] ml-1.5">· {formatDate(inst.paidDate)}</span>
            </>
          ) : inst.status === 'Missed' ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-[8px] bg-[#F28B7A]/15 text-[#B93822] border border-[#F28B7A]/40 font-semibold text-[11px]">
              {inst.missedReason || 'Delayed'}
            </span>
          ) : inst.status === 'Due Today' ? (
            <span className="inline-flex items-center px-2 py-0.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] rounded-[8px] font-semibold text-[11px] whitespace-nowrap">
              Due Today
            </span>
          ) : (
            <span className="text-[#496B50]/75">Upcoming</span>
          )}
        </td>
        <td className="py-2.5 pl-2.5 pr-5 md:pr-6 text-right whitespace-nowrap">{actionEl}</td>
      </tr>
    );
  };

  const renderActiveTab = () => {
    if (!activeLoan) {
      return (
        <div className="bg-white rounded-lg p-8 text-center border border-[#B6C9B2] mb-8">
          <div className="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-[#202C24]">No Active Running Loan</h3>
          <p className="text-xs text-[#496B50] max-w-md mx-auto mt-1">
            You do not currently have an active running loan. Check your Previously Closed Loans to view settled cycles and No Due Certificates (NOC).
          </p>
        </div>
      );
    }

    const completionPct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
    const dueStatus = getDueStatusBadge(activeLoan.nextCollectionDate);
    const cycleTitle = activeLoan.cycleName.replace(' (Micro-Support)', '');
    const ringRadius = 48;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const paidInsts = activeLoan.schedule.filter(i => i.status === 'Paid');
    const otherInsts = activeLoan.schedule.filter(i => i.status !== 'Paid');

    return (
      <>
        <div className="loan-dashboard-grid">
          <section className="loan-card" aria-label="Loan details">
            <div className="loan-card-header">
              <div>
                <div className="loan-card-title-row">
                  <h2 className="loan-card-title loan-card-nums" style={{ color: 'var(--sage-soft)' }}>
                    Principal: <strong style={{ color: 'var(--white)', fontWeight: 600 }}>{formatCurrency(activeLoan.principal)}</strong>
                    <span className="inline-block sm:ml-2.5">({cycleTitle})</span>
                  </h2>
                </div>
              </div>

              <div className="loan-card-emi">
                <p className="loan-card-emi-label">Amount due</p>
                <p className="loan-card-emi-amount loan-card-nums">{formatCurrency(activeLoan.weeklyEmi)}</p>
              </div>
            </div>

            <div className="loan-card-timeline">
              <div className="loan-card-progress-row">
                <span className="loan-card-emi-label loan-card-nums">
                  Tenure: <strong className="text-white font-semibold">{activeLoan.tenureWeeks} weeks</strong>
                </span>
              </div>
            </div>

            <div className="loan-card-stats">
              <div className="loan-card-stat">
                <p className="loan-card-stat-label">Outstanding Principal</p>
                <p className="loan-card-stat-value loan-card-nums">{formatCurrency(activeLoan.outstandingPrincipal)}</p>
                <p className="loan-card-stat-caption loan-card-nums">
                  Principal Repaid {formatCurrency(activeLoan.principal - activeLoan.outstandingPrincipal)}
                </p>
              </div>

              <div className="loan-card-stat">
                <p className="loan-card-stat-label">Outstanding Interest</p>
                <p className="loan-card-stat-value loan-card-nums">{formatCurrency(activeLoan.outstandingInterest)}</p>
                <p className="loan-card-stat-caption loan-card-nums">
                  Interest Paid {formatCurrency(activeLoan.interest - activeLoan.outstandingInterest)}
                </p>
              </div>

              <div className="loan-card-stat loan-card-stat--focus">
                <p className="loan-card-stat-label">Total Balance Remaining</p>
                <p className="loan-card-stat-value loan-card-nums">{formatCurrency(activeLoan.totalOutstanding)}</p>
                <p className="loan-card-stat-caption loan-card-nums">
                  Total collected {formatCurrency(activeLoan.totalPaidAmount)}
                </p>
              </div>
            </div>
          </section>

          <aside className="loan-progress-card" aria-label="Loan repayment percentage">
            <div className="loan-ring-wrap">
              <svg className="loan-ring-svg" viewBox="0 0 120 120" role="img" aria-label={`${completionPct}% of loan paid`}>
                <circle className="loan-ring-track" cx="60" cy="60" r={ringRadius} />
                <circle
                  ref={ringFillRef}
                  id="loanRingFill"
                  className="loan-ring-fill"
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  strokeDasharray={ringCircumference.toFixed(2)}
                  strokeDashoffset={ringCircumference.toFixed(2)}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div className="loan-ring-center">
                <span ref={ringPctRef} id="loanRingPct" className="loan-ring-pct">0%</span>
                <span className="loan-ring-sub">Paid</span>
              </div>
            </div>
            <div className="w-full border-t border-[#E8EFE5] pt-3 space-y-1.5 text-[11px] tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase tracking-[0.04em] text-[#496B50] font-medium">Due Date</span>
                <strong className="text-[#202C24] font-semibold">{formatLongDate(activeLoan.nextCollectionDate)}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="uppercase tracking-[0.04em] text-[#496B50] font-medium">Paid / Remaining</span>
                <strong className="text-[#202C24] font-semibold">
                  {activeLoan.totalPaidWeeks} / {activeLoan.tenureWeeks - activeLoan.totalPaidWeeks} weeks
                </strong>
              </div>
              <div className="pt-1 flex justify-center">
                <span className={`loan-status-badge loan-status-badge--${dueStatus.variant}`}>{dueStatus.text}</span>
              </div>
            </div>
          </aside>
        </div>

        <div id="emiScheduleSection" className="scroll-mt-20 bg-white rounded-[20px] p-4 sm:p-5 md:p-6 border border-[#B6C9B2] mb-8 w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#202C24]">Weekly EMI Schedule &amp; Status</h3>
            </div>
            {paidInsts.length > 0 && (
              <button
                type="button"
                onClick={() => setPaidWeeksExpanded(prev => !prev)}
                aria-expanded={paidWeeksExpanded}
                className="sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#F4F7F2] text-[#202C24] border border-[#B6C9B2] text-xs font-semibold cursor-pointer"
              >
                <span>{paidWeeksExpanded ? 'Hide paid' : `Show ${paidInsts.length} paid`}</span>
                <svg className={`w-3.5 h-3.5 transition-transform ${paidWeeksExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            )}
          </div>

          <div className="sm:hidden space-y-2.5 text-xs tabular-nums">
            {[...(paidWeeksExpanded ? paidInsts : []), ...otherInsts].map(inst => {
              const isPaid = inst.status === 'Paid';
              const isMissed = inst.status === 'Missed';
              const isDueToday = inst.status === 'Due Today';
              const cardBorder = isMissed
                ? 'bg-[#FDF6F4] border-[#F28B7A]/45'
                : isDueToday
                  ? 'bg-[#F8FAF7] border-[#B6C9B2]'
                  : 'bg-white border-[#E8EFE5]';

              return (
                <div key={inst.week} className={`rounded-[12px] border p-3 space-y-2 ${cardBorder}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[#202C24]">W{inst.week}</span>
                      <span className="text-[#496B50] font-medium">{formatDate(inst.dueDate)}</span>
                    </div>
                    <span className="font-bold text-sm text-[#202C24] shrink-0">{formatCurrency(inst.emi)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#496B50]">
                    <span>Principal {formatCurrency(inst.principal)} · Interest {formatCurrency(inst.interest)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E8EFE5]/80">
                    <div>
                      {isPaid ? (
                        <span className="text-[11px] text-[#202C24] font-medium">
                          {inst.mode} <span className="text-[#496B50]">· {formatDate(inst.paidDate)}</span>
                        </span>
                      ) : isMissed ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-[8px] bg-[#F28B7A]/15 text-[#B93822] border border-[#F28B7A]/40 font-semibold text-[11px]">
                          {inst.missedReason || 'Delayed'}
                        </span>
                      ) : isDueToday ? (
                        <span className="inline-flex items-center px-2 py-0.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] rounded-[8px] font-semibold text-[11px]">
                          Due Today
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#496B50]/75">Upcoming</span>
                      )}
                    </div>

                    <div>
                      {isPaid ? (
                        <button
                          type="button"
                          onClick={() => openReceiptModal(inst.receiptNo)}
                          className="min-h-[34px] px-3 py-1 bg-[#E8EFE5] text-[#202C24] hover:bg-[#202C24] hover:text-white rounded-[8px] text-xs font-semibold border border-[#B6C9B2] inline-flex items-center cursor-pointer"
                        >
                          Slip
                        </button>
                      ) : isDueToday ? (
                        <span className="text-[#496B50] text-[11px] font-medium">Awaiting Agent</span>
                      ) : isMissed ? (
                        <span className="text-[#B93822] text-[11px] font-semibold">Missed Payment</span>
                      ) : (
                        <span className="text-[#496B50]/60 text-[11px]">—</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden sm:block overflow-x-auto -mx-5 md:-mx-6">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="bg-[#F4F7F2] text-[#496B50] uppercase text-[11px] tracking-wider border-y border-[#B6C9B2]">
                  <th scope="col" className="py-2.5 pl-5 md:pl-6 pr-2.5 font-semibold">Instalment</th>
                  <th scope="col" className="py-2.5 px-2.5 font-semibold">Due Date</th>
                  <th scope="col" className="py-2.5 px-2.5 font-semibold text-right">Principal</th>
                  <th scope="col" className="py-2.5 px-2.5 font-semibold text-right">Interest</th>
                  <th scope="col" className="py-2.5 px-2.5 font-semibold text-right">Weekly EMI</th>
                  <th scope="col" className="py-2.5 px-2.5 font-semibold">Payment Info</th>
                  <th scope="col" className="py-2.5 pl-2.5 pr-5 md:pr-6 font-semibold text-right whitespace-nowrap">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5] font-medium">
                {paidInsts.length > 0 && (
                  <tr
                    onClick={() => setPaidWeeksExpanded(prev => !prev)}
                    className="bg-[#F4F7F2] hover:bg-[#E8EFE5] transition-colors cursor-pointer select-none"
                  >
                    <td colSpan={7} className="py-2.5 px-5 md:px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setPaidWeeksExpanded(prev => !prev); }}
                        aria-expanded={paidWeeksExpanded}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-white text-[#202C24] border border-[#B6C9B2] hover:bg-[#202C24] hover:text-white hover:border-[#202C24] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <span>{paidWeeksExpanded ? 'Hide paid' : `Show ${paidInsts.length} paid`}</span>
                        <svg className={`w-3.5 h-3.5 transition-transform ${paidWeeksExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                )}
                {paidWeeksExpanded && paidInsts.map(renderScheduleRow)}
                {otherInsts.map(renderScheduleRow)}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const renderClosedTab = () => {
    const totalSettledCapital = closedLoans.reduce((sum, l) => sum + l.principal, 0);

    return (
      <>
        <section className="loan-card" aria-label="Closed loans summary">
          <div className="loan-card-header" style={{ marginBottom: 0 }}>
            <div>
              <div className="loan-card-title-row">
                <h3 className="loan-card-title">Closed Loan Records</h3>
              </div>
            </div>

            <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-4 sm:gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
              <div className="text-left sm:text-right">
                <p className="loan-card-emi-label">Settled Accounts</p>
                <p className="loan-card-stat-value loan-card-nums" style={{ margin: '2px 0 0' }}>
                  {closedLoans.length} {closedLoans.length === 1 ? 'Loan' : 'Loans'}
                </p>
              </div>
              <div className="text-left sm:text-right pl-4 sm:pl-6 border-l border-white/15">
                <p className="loan-card-emi-label">Repaid Capital</p>
                <p className="loan-card-stat-value loan-card-nums" style={{ margin: '2px 0 0', color: 'var(--white)' }}>
                  {formatCurrency(totalSettledCapital)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {borrowerCard}

        <div className="space-y-6">
          {closedLoans.length > 0 ? (
            <div className="space-y-4">
              {closedLoans.map(cl => {
                const clSector = state.sectors.find(s => s.id === cl.sectorId);
                const clSectorName = clSector ? clSector.name : cl.sectorId;
                return (
                  <div key={cl.id} className="bg-white rounded-[12px] p-4 sm:p-5 md:p-6 border border-[#B6C9B2] transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8EFE5]">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg sm:text-xl font-semibold text-[#202C24]">{cl.cycleName.replace(' (Micro-Support)', '')}</h4>
                        </div>
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] uppercase tracking-wider font-medium text-[#496B50] tabular-nums mt-1.5">
                          <span>Disbursed on <strong className="text-[#202C24] font-bold">{formatLongDate(cl.disbursedDate)}</strong></span>
                          <span>Closed <strong className="text-[#202C24] font-bold">{cl.closureDate ? formatLongDate(cl.closureDate) : 'Settled'}</strong></span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 my-4 py-3 border-b border-[#E8EFE5] text-xs tabular-nums">
                      <div>
                        <span className="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">Total Principal Repaid:</span>
                        <p className="text-sm sm:text-base font-semibold text-[#202C24] mt-1">{formatCurrency(cl.principal)}</p>
                      </div>
                      <div>
                        <span className="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">Total Interest Paid:</span>
                        <p className="text-sm sm:text-base font-semibold text-[#202C24] mt-1">{formatCurrency(cl.interest)}</p>
                      </div>
                      <div>
                        <span className="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">Total Settled Amount:</span>
                        <p className="text-sm sm:text-base font-semibold text-[#202C24] mt-1">{formatCurrency(cl.totalRepayable)}</p>
                      </div>
                      <div>
                        <span className="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">Tenure Completed:</span>
                        <p className="text-sm sm:text-base font-semibold text-[#202C24] mt-1">{cl.tenureWeeks} of {cl.tenureWeeks} weeks</p>
                      </div>
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="text-[11px] uppercase tracking-wider font-medium text-[#496B50]">
                        Centre: <strong className="text-[#202C24] font-semibold">{clSectorName}</strong>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => setLedgerLoanId(cl.id)}
                          className="w-full sm:w-auto min-h-[40px] justify-center px-3.5 py-2 bg-[#E8EFE5] text-[#202C24] font-semibold rounded-[8px] border border-[#B6C9B2] flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>View Repayment Ledger ({cl.tenureWeeks} weeks)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-lg p-12 text-center border border-[#B6C9B2] text-[#496B50] text-xs">
              <div className="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="font-semibold text-[#202C24] text-sm">No Previously Closed Loans for this Client</p>
              <p className="mt-1 max-w-sm mx-auto">
                This client has not completed any prior loan cycles. Switch borrower above to inspect completed cycles with full NOC certificates.
              </p>
            </div>
          )}
        </div>
      </>
    );
  };

  const ledgerLoan = ledgerLoanId ? state.loans.find(l => l.id === ledgerLoanId) : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {clientSubTab === 'active' ? (
        <>
          {borrowerCard}
          {renderActiveTab()}
        </>
      ) : (
        renderClosedTab()
      )}

      {ledgerLoan && (
        <div
          id="closedLedgerModalBackdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="closedLedgerModalTitle"
          onClick={(e) => { if (e.target === e.currentTarget) setLedgerLoanId(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn"
        >
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl max-w-3xl w-full border border-[#B6C9B2] overflow-hidden my-4 sm:my-8 max-h-[92vh] flex flex-col">
            <div className="bg-[#202C24] text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2 border-b border-[#496B50]/40 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 id="closedLedgerModalTitle" className="text-sm sm:text-base font-semibold truncate">Completed Repayment Ledger</h3>
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#B6C9B2] tabular-nums mt-0.5">
                  <span>{ledgerLoan.id}</span>
                  <span>{ledgerLoan.cycleName.replace(' (Micro-Support)', '')}</span>
                  <span>{ledgerLoan.clientName}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setLedgerLoanId(null)}
                className="text-[#B6C9B2] hover:text-white text-lg min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-xs tabular-nums">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 p-3.5 sm:p-4 bg-[#E8EFE5] rounded-lg border border-[#B6C9B2] mb-5">
                <div>
                  <span className="text-[#496B50] font-medium">Principal Repaid:</span>
                  <p className="text-base sm:text-lg font-semibold text-[#202C24] mt-0.5">{formatCurrency(ledgerLoan.principal)}</p>
                </div>
                <div>
                  <span className="text-[#496B50] font-medium">Interest Paid:</span>
                  <p className="text-base sm:text-lg font-semibold text-[#202C24] mt-0.5">{formatCurrency(ledgerLoan.interest)}</p>
                </div>
                <div>
                  <span className="text-[#496B50] font-medium">Total Settled Amount:</span>
                  <p className="text-base sm:text-lg font-semibold text-[#202C24] mt-0.5">{formatCurrency(ledgerLoan.totalRepayable)}</p>
                </div>
              </div>

              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="bg-[#E8EFE5] text-[#202C24] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                    <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">#</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">Due Date</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Weekly EMI</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Principal</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Interest</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">Payment Info</th>
                    <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5] font-medium">
                  {ledgerLoan.schedule.map(inst => (
                    <tr key={inst.week} className="hover:bg-[#E8EFE5]/40">
                      <td className="py-2 px-3 font-semibold text-[#202C24] whitespace-nowrap">W{inst.week}</td>
                      <td className="py-2 px-3 text-[#496B50] whitespace-nowrap">{formatDate(inst.dueDate)}</td>
                      <td className="py-2 px-3 font-semibold text-[#202C24] text-right whitespace-nowrap">{formatCurrency(inst.emi)}</td>
                      <td className="py-2 px-3 text-[#496B50] text-right whitespace-nowrap">{formatCurrency(inst.principal)}</td>
                      <td className="py-2 px-3 text-[#496B50] text-right whitespace-nowrap">{formatCurrency(inst.interest)}</td>
                      <td className="py-2 px-3 text-[11px] text-[#496B50] whitespace-nowrap">
                        <div className="text-[#202C24] font-medium">{inst.mode || 'Cash'}</div>
                        <div className="text-[10px] text-[#496B50]">{inst.paidDate ? formatDate(inst.paidDate) : 'Paid on time'}</div>
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 bg-[#E8EFE5] text-[#496B50] border border-[#B6C9B2] text-[10px] font-semibold rounded">
                          ✓ Paid
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            <div className="bg-[#E8EFE5]/60 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#B6C9B2] flex flex-col sm:flex-row sm:flex-wrap justify-end gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => downloadClosedLoanLedger(ledgerLoan)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] rounded-md text-xs font-semibold transition-colors cursor-pointer"
              >
                Download Ledger
              </button>
              <button
                type="button"
                onClick={() => openClosureModal(ledgerLoan.id)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#202C24] text-white rounded-md text-xs font-semibold transition-colors cursor-pointer"
              >
                View Clearance Certificate (NOC)
              </button>
              <button
                type="button"
                onClick={() => setLedgerLoanId(null)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-[#B6C9B2] bg-white rounded-md text-[#202C24] text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
