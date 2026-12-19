import React, { useState } from 'react';
import { formatMonthLabel, formatShortDate } from '../../utils/formatters.js';

export default function AdminAgentsTab({
  state,
  store,
  selectedAgentReportId,
  setSelectedAgentReportId,
  agentReportFilters,
  setAgentReportFilters,
  onOpenAddAgentModal,
  onToggleAgentStatus,
  onOpenFollowUpModal,
  onOpenRaiseQueryModal,
  onOpenUpdateQueryModal,
}) {
  const [expandedAgentCentres, setExpandedAgentCentres] = useState({});

  if (selectedAgentReportId) {
    const rep = store.getAgentReferralReport(selectedAgentReportId);
    if (!rep) return null;

    const {
      agent,
      assignedCentreNames,
      kpis,
      borrowerRows,
      ageingBuckets,
      monthlyTrend,
      isAutoFlagged,
      flagReasons,
      fairness,
      queryLog,
    } = rep;
    const isActive = agent.status === 'Active';

    const filteredRows = borrowerRows.filter(r => {
      if (agentReportFilters.status !== 'All' && r.status !== agentReportFilters.status) return false;
      if (agentReportFilters.centre !== 'All' && r.sectorName !== agentReportFilters.centre) return false;
      return true;
    });

    const uniqueCentres = [...new Set(borrowerRows.map(r => r.sectorName))];
    const maxBucket = Math.max(1, ...Object.values(ageingBuckets));
    const bucketEntries = [
      { label: '0–7d', value: ageingBuckets['0-7'] },
      { label: '8–30d', value: ageingBuckets['8-30'] },
      { label: '31–60d', value: ageingBuckets['31-60'] },
      { label: '60+d', value: ageingBuckets['60+'] },
    ];

    const linePts = monthlyTrend.length > 0 ? monthlyTrend : [{ month: '2026-12', onTimePct: kpis.onTimePct }];
    const svgW = 340;
    const svgH = 144;
    const padX = 28;
    const plotTop = 22;
    const plotBottom = 116;
    const stepX = linePts.length > 1 ? (svgW - padX * 2) / (linePts.length - 1) : 0;
    const polyPoints = linePts
      .map((pt, idx) => {
        const x = linePts.length > 1 ? padX + idx * stepX : svgW / 2;
        const y = plotTop + ((100 - pt.onTimePct) / 100) * (plotBottom - plotTop);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const statusBadge = (status) => {
      if (status === 'On track') return 'bg-[#E8EFE5] text-[#496B50]';
      if (status === 'Late') return 'bg-[#E8EFE5] text-[#202C24]';
      return 'bg-[#FEE2E2] text-[#991B1B]';
    };

    const queryStatusBadge = (st) => {
      if (st === 'Resolved') return 'bg-[#E8EFE5] text-[#496B50]';
      if (st === 'Escalated') return 'bg-[#FEE2E2] text-[#991B1B]';
      return 'bg-[#E8EFE5] text-[#202C24]';
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedAgentReportId(null)}
            className="px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-sm font-semibold rounded-[8px] cursor-pointer"
          >
            ← Collection Agents
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#202C24] text-white text-sm font-semibold rounded-[8px] cursor-pointer"
          >
            Print Report
          </button>
        </div>

        <div className="rounded-[20px] border border-[#B6C9B2] overflow-hidden bg-white">
          <div className="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xl font-semibold text-white">{agent.name}</h3>
                <span className="text-sm text-[#B6C9B2] tabular-nums">{agent.id}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-[#B6C9B2]">{agent.status}</span>
                {isAutoFlagged && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#B93822] text-white">Review Flagged</span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#B6C9B2]">
                <span>
                  Centres:{' '}
                  <strong className="text-white font-medium">
                    {assignedCentreNames.length > 0 ? assignedCentreNames.join(', ') : 'None'}
                  </strong>
                </span>
                <span>
                  Joined: <strong className="text-white font-medium tabular-nums">{formatShortDate(agent.joinedDate)}</strong>
                </span>
                {!isActive && agent.deactivatedDate && (
                  <span>
                    Deactivated:{' '}
                    <strong className="text-white font-medium tabular-nums">{formatShortDate(agent.deactivatedDate)}</strong>
                  </span>
                )}
              </div>
            </div>
            <div className="text-left sm:text-right text-sm text-[#B6C9B2]">
              <div>
                Centre Avg On-Time: <strong className="text-white tabular-nums">{fairness.centreAvgOnTimePct}%</strong>
              </div>
              {isAutoFlagged && <div className="mt-1 text-xs text-[#B6C9B2]">{flagReasons[0]}</div>}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#E8EFE5]">
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">Referred</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.borrowersReferred}</p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">Active Loans</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.activeLoans}</p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">Disbursed</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">₹{kpis.totalDisbursed.toLocaleString('en-IN')}</p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">On-Time EMI</div>
              <p className="text-xl font-semibold text-[#496B50] tabular-nums mt-1">{kpis.onTimePct}%</p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">Overdue</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.overdueBorrowersCount}</p>
              <p className="text-xs text-[#496B50] tabular-nums">₹{kpis.totalOverdueAmount.toLocaleString('en-IN')}</p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">PAR 30 / 60 / 90</div>
              <p className="text-sm font-semibold text-[#202C24] tabular-nums mt-1.5">
                {kpis.par.par30Pct}% · {kpis.par.par60Pct}% · {kpis.par.par90Pct}%
              </p>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium uppercase tracking-[0.04em] text-[#496B50]">Defaulted</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.defaultedCount}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-[20px] border border-[#B6C9B2] p-5">
            <h4 className="text-sm font-semibold text-[#202C24] mb-4">Overdue Ageing</h4>
            <div className="space-y-3">
              {bucketEntries.map(b => {
                const pct = Math.round((b.value / maxBucket) * 100);
                return (
                  <div key={b.label} className="grid grid-cols-12 items-center gap-3 text-sm">
                    <span className="col-span-2 text-[#496B50] tabular-nums font-medium">{b.label}</span>
                    <div className="col-span-7 h-2 bg-[#E8EFE5] rounded-full overflow-hidden">
                      <div className="h-full bg-[#496B50] rounded-full" style={{ width: `${b.value > 0 ? Math.max(4, pct) : 0}%` }} />
                    </div>
                    <span className="col-span-3 text-right tabular-nums font-semibold text-[#202C24]">₹{b.value.toLocaleString('en-IN')}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#B6C9B2] p-5">
            <h4 className="text-sm font-semibold text-[#202C24] mb-2">Monthly On-Time Repayments</h4>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-36">
              <line x1={padX} y1={plotTop} x2={svgW - padX} y2={plotTop} stroke="#E8EFE5" strokeWidth="1" />
              <line x1={padX} y1={(plotTop + plotBottom) / 2} x2={svgW - padX} y2={(plotTop + plotBottom) / 2} stroke="#E8EFE5" strokeWidth="1" />
              <line x1={padX} y1={plotBottom} x2={svgW - padX} y2={plotBottom} stroke="#E8EFE5" strokeWidth="1" />
              {linePts.length > 1 && <polyline fill="none" stroke="#496B50" strokeWidth="2" points={polyPoints} />}
              {linePts.map((pt, idx) => {
                const x = linePts.length > 1 ? padX + idx * stepX : svgW / 2;
                const y = plotTop + ((100 - pt.onTimePct) / 100) * (plotBottom - plotTop);
                return (
                  <g key={pt.month}>
                    <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="3.5" fill="#202C24" />
                    <text x={x.toFixed(1)} y={svgH - 6} textAnchor="middle" fontSize="10" fill="#496B50">
                      {formatMonthLabel(pt.month).split(' ')[0]}
                    </text>
                    <text x={x.toFixed(1)} y={Math.max(12, y - 8).toFixed(1)} textAnchor="middle" fontSize="10" fill="#202C24" fontWeight="600">
                      {pt.onTimePct}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-[#202C24]">Referred Borrowers ({filteredRows.length})</h4>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <select
                aria-label="Filter borrowers by status"
                value={agentReportFilters.status}
                onChange={e => setAgentReportFilters(prev => ({ ...prev, status: e.target.value }))}
                className="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]"
              >
                {['All', 'On track', 'Late'].map(st => (
                  <option key={st} value={st}>Status: {st}</option>
                ))}
              </select>
              <select
                aria-label="Filter borrowers by centre"
                value={agentReportFilters.centre}
                onChange={e => setAgentReportFilters(prev => ({ ...prev, centre: e.target.value }))}
                className="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]"
              >
                <option value="All">Centre: All</option>
                {uniqueCentres.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">Loan ID</th>
                  <th className="py-3 px-3 text-right">EMI</th>
                  <th className="py-3 px-3 text-right">EMIs Paid</th>
                  <th className="py-3 px-3 text-right">Days Overdue</th>
                  <th className="py-3 px-3 text-right">Overdue</th>
                  <th className="py-3 px-3 text-left">Status</th>
                  <th className="py-3 px-3 text-left">Last Follow-Up</th>
                  <th className="py-3 pl-3 pr-6 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[#496B50]">No referred borrowers match the selected filters.</td>
                  </tr>
                ) : (
                  filteredRows.map(r => (
                    <tr key={r.clientId}>
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24]">{r.borrowerName}</div>
                        <div className="text-xs text-[#496B50]">{r.sectorName}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">{r.loanId}</td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-[#202C24]">
                        {r.weeklyEmi > 0 ? `₹${r.weeklyEmi.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                        {r.totalWeeks > 0 ? `${r.paidWeeks} / ${r.totalWeeks}` : '—'}
                      </td>
                      <td className={`py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold ${r.daysOverdue > 0 ? 'text-[#B93822]' : 'text-[#202C24]'}`}>
                        {r.daysOverdue}
                      </td>
                      <td className={`py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold ${r.overdueAmount > 0 ? 'text-[#B93822]' : 'text-[#202C24]'}`}>
                        ₹{r.overdueAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(r.status)}`}>{r.status}</span>
                        {r.reasonCode && r.reasonCode !== 'None' && (
                          <div className="text-xs text-[#496B50] mt-0.5">{r.reasonCode}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="tabular-nums font-medium text-[#202C24]">{formatShortDate(r.lastFollowUpDate)}</div>
                        <div className="text-xs text-[#496B50] truncate">{r.lastFollowUpNote}</div>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenFollowUpModal(agent.id, r.clientId, r.loanId, r.borrowerName)}
                          className="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-xs font-medium cursor-pointer"
                        >
                          Follow-up
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-[#202C24]">Agent Query Log</h4>
            <button
              type="button"
              onClick={() => onOpenRaiseQueryModal(agent.id)}
              className="px-3 py-1.5 bg-[#202C24] text-white text-sm font-semibold rounded-[8px] cursor-pointer"
            >
              + Raise Query
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Date</th>
                  <th className="py-3 px-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">Issue</th>
                  <th className="py-3 px-3 text-left">Agent&apos;s Response</th>
                  <th className="py-3 px-3 text-left">Admin Remark</th>
                  <th className="py-3 px-3 text-left">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {queryLog.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#496B50]">No queries raised against this agent.</td>
                  </tr>
                ) : (
                  queryLog.map(q => (
                    <tr key={q.id}>
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap tabular-nums text-[#202C24]">
                        <div>{formatShortDate(q.date)}</div>
                        <div className="text-xs text-[#496B50]">Due: {formatShortDate(q.deadlineDate)}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24]">{q.borrowerName}</div>
                        <div className="text-xs text-[#496B50] tabular-nums">{q.loanId}</div>
                      </td>
                      <td className="py-3.5 px-3 text-[#202C24] max-w-xs">{q.issue}</td>
                      <td className="py-3.5 px-3 text-[#496B50] max-w-xs">
                        {q.agentResponse ? `${q.agentResponse}${q.actionPlan ? ` · ${q.actionPlan}` : ''}` : 'Awaiting response'}
                      </td>
                      <td className="py-3.5 px-3 text-[#496B50] max-w-xs">{q.adminRemark || '-'}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${queryStatusBadge(q.status)}`}>{q.status}</span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenUpdateQueryModal(q.id)}
                          className="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-xs font-medium cursor-pointer"
                        >
                          Update / Decide
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#202C24]">Collection Agents Management</h3>
        </div>
        <button
          type="button"
          onClick={onOpenAddAgentModal}
          className="px-4 py-2 bg-[#202C24] text-white text-sm font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <span>+ Add New Agent</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {state.agents.map(agent => {
          const isActive = agent.status === 'Active';
          const rep = store.getAgentReferralReport(agent.id);
          const onTimePct = rep ? rep.kpis.onTimePct : 100;
          const overdueCount = rep ? rep.kpis.overdueBorrowersCount : 0;
          const centreLabel = rep && rep.assignedCentreNames.length > 0 ? rep.assignedCentreNames.join(', ') : 'None';

          const onTimeTone =
            onTimePct >= 90 ? 'text-[#496B50]' : onTimePct >= 75 ? 'text-[#202C24]' : 'text-[#B93822]';
          const overdueTone =
            overdueCount === 0 ? 'text-[#496B50]' : overdueCount === 1 ? 'text-[#202C24]' : 'text-[#B93822]';

          return (
            <div key={agent.id} className="bg-white rounded-[16px] border border-[#B6C9B2] overflow-hidden flex flex-col justify-between">
              <div>
                <div className="px-6 py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-semibold text-[#202C24] truncate">{agent.name}</h4>
                      <span className={`text-sm font-medium ${isActive ? 'text-[#496B50]' : 'text-[#B93822]'}`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-[#496B50] tabular-nums">
                      <span className="font-medium text-[#202C24]">{agent.id}</span>
                      <span>{agent.mobile}</span>
                      <span className="truncate">{agent.email}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm text-[#496B50]">Collections</div>
                    <p className="text-lg font-semibold text-[#202C24] tabular-nums mt-0.5">
                      ₹{agent.totalCollections?.toLocaleString('en-IN') || 0}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#E8EFE5] border-t border-[#E8EFE5]">
                  <div className="px-5 py-3">
                    <div className="text-xs text-[#496B50]">On-time EMI</div>
                    <p className={`text-sm font-semibold tabular-nums mt-0.5 ${onTimeTone}`}>{onTimePct}%</p>
                  </div>
                  <div className="px-5 py-3">
                    <div className="text-xs text-[#496B50]">Overdue</div>
                    <p className={`text-sm font-semibold tabular-nums mt-0.5 ${overdueTone}`}>
                      {overdueCount} {overdueCount === 1 ? 'borrower' : 'borrowers'}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-4 pt-2 border-b border-[#E8EFE5]">
                  <div className="bg-[#202C24] rounded-[14px] p-4">
                    <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#B6C9B2]">
                      Assigned Centres
                    </div>
                    <div className="flex items-baseline gap-2 mt-1.5">
                      <span className="text-2xl font-semibold text-white tabular-nums leading-none">
                        {agent.assignedSectors.length}
                      </span>
                      <span className="text-xs text-[#B6C9B2]">
                        {agent.assignedSectors.length === 1 ? 'centre' : 'centres'}
                      </span>
                    </div>
                    {agent.assignedSectors.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {(expandedAgentCentres[agent.id]
                          ? agent.assignedSectors
                          : agent.assignedSectors.slice(0, 4)
                        ).map(secId => {
                          const sec = state.sectors.find(s => s.id === secId);
                          return (
                            <span
                              key={secId}
                              title={sec ? `${secId}: ${sec.name}` : secId}
                              className="px-2.5 py-1 rounded-[7px] bg-white/10 text-white text-xs font-medium tabular-nums"
                            >
                              {secId.replace(/^SEC-/, '')}
                            </span>
                          );
                        })}
                        {agent.assignedSectors.length > 4 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedAgentCentres(prev => ({
                                ...prev,
                                [agent.id]: !prev[agent.id],
                              }))
                            }
                            className="px-2.5 py-1 rounded-[7px] border border-white/25 text-[#B6C9B2] hover:text-white hover:border-white/50 text-xs font-medium tabular-nums transition-colors cursor-pointer"
                          >
                            {expandedAgentCentres[agent.id]
                              ? 'Less'
                              : `+${agent.assignedSectors.length - 4}`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#496B50] min-w-0 flex-1">
                  {!isActive && agent.deactivatedReason
                    ? agent.deactivatedReason
                    : `Joined ${formatShortDate(agent.joinedDate)}`}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAgentReportId(agent.id);
                      setAgentReportFilters({ status: 'All', centre: 'All' });
                    }}
                    className="px-3.5 py-1.5 rounded-[8px] text-sm font-semibold bg-[#202C24] text-white cursor-pointer"
                  >
                    View Report
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleAgentStatus(agent.id)}
                    className={`px-3.5 py-1.5 rounded-[8px] text-sm font-semibold bg-white border border-[#B6C9B2] cursor-pointer ${
                      isActive ? 'text-[#B93822]' : 'text-[#496B50]'
                    }`}
                  >
                    {isActive ? 'Deactivate Agent' : 'Reactivate Agent'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
