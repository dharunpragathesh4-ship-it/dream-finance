import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym || '-';
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

function formatShortDate(dateStr) {
  if (!dateStr || dateStr === '-') return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminPortal() {
  const { state, store } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedReportMonth, setSelectedReportMonth] = useState(null);
  const [selectedAgentReportId, setSelectedAgentReportId] = useState(null);
  const [agentReportFilters, setAgentReportFilters] = useState({ status: 'All', centre: 'All' });
  const [disbModes, setDisbModes] = useState({});

  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [fuType, setFuType] = useState('Call');
  const [fuReason, setFuReason] = useState('None');
  const [fuOutcome, setFuOutcome] = useState('');

  const [raiseQueryAgentId, setRaiseQueryAgentId] = useState(null);
  const [qryBorrowerValue, setQryBorrowerValue] = useState('');
  const [qryIssue, setQryIssue] = useState('');
  const [qryDeadlineDays, setQryDeadlineDays] = useState(3);

  const [updateQueryId, setUpdateQueryId] = useState(null);
  const [uqResponse, setUqResponse] = useState('');
  const [uqPlan, setUqPlan] = useState('');
  const [uqRemark, setUqRemark] = useState('');
  const [uqStatus, setUqStatus] = useState('Open');

  const [showAddAgentModal, setShowAddAgentModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentMobile, setNewAgentMobile] = useState('9843109922');
  const [newAgentPassword, setNewAgentPassword] = useState('Dream@2026');
  const [newAgentSectors, setNewAgentSectors] = useState([]);

  const [showAddSectorModal, setShowAddSectorModal] = useState(false);
  const [newSecName, setNewSecName] = useState('');
  const [newSecLocality, setNewSecLocality] = useState('');
  const [newSecAgent, setNewSecAgent] = useState(state.agents.find(a => a.status === 'Active')?.id || 'AGT-01');

  const [showAddCycleModal, setShowAddCycleModal] = useState(false);
  const [newCycName, setNewCycName] = useState('');
  const [newCycP, setNewCycP] = useState('');
  const [newCycI, setNewCycI] = useState('');
  const [newCycW, setNewCycW] = useState('');
  const [newCycWeeklyEmi, setNewCycWeeklyEmi] = useState('');
  const [newCycDesc, setNewCycDesc] = useState('');

  const handleSetTab = (tab) => {
    setActiveTab(tab);
    if (tab !== 'agents') setSelectedAgentReportId(null);
  };

  const viewAgentReport = (agentId) => {
    setSelectedAgentReportId(agentId);
    setAgentReportFilters({ status: 'All', centre: 'All' });
  };

  const approveRequest = (requestId) => {
    const disbMode = disbModes[requestId] || 'Direct Bank Transfer (NEFT)';
    const ref = `DISB-RMS-${Date.now().toString().slice(-4)}`;
    try {
      const loan = store.approveLoanRequest(requestId, disbMode, ref);
      alert(
        `Loan ${loan.id} Approved!\nPrincipal ₹${loan.principal} disbursed to ${loan.clientName}.\nAutomated ${loan.tenureWeeks}-week EMI schedule generated with weekly EMI of ₹${loan.weeklyEmi}.`
      );
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  const promptReject = (requestId) => {
    const reason = prompt('Enter mandatory rejection reason for this loan request:');
    if (!reason) return;
    try {
      store.rejectLoanRequest(requestId, reason);
      alert('Loan request rejected and recorded in audit log.');
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  const toggleAgentStatus = (agentId) => {
    const agent = state.agents.find(a => a.id === agentId);
    if (!agent) return;
    if (agent.status === 'Active') {
      const reason = prompt(
        `Enter reason for deactivating agent ${agent.name} (e.g. Left company / Resigned). All historical loan and payment records are preserved:`
      );
      if (!reason) return;
      store.toggleAgentStatus(agentId, reason);
    } else {
      store.toggleAgentStatus(agentId);
    }
  };

  const openFollowUpModal = (agentId, clientId, loanId, borrowerName) => {
    setFollowUpTarget({ agentId, clientId, loanId, borrowerName });
    setFuType('Call');
    setFuReason('None');
    setFuOutcome('');
  };

  const submitFollowUp = (e) => {
    e.preventDefault();
    if (!followUpTarget) return;
    store.addFollowUpLog({
      agentId: followUpTarget.agentId,
      clientId: followUpTarget.clientId,
      loanId: followUpTarget.loanId,
      type: fuType,
      reasonCode: fuReason,
      outcome: fuOutcome
    });
    setFollowUpTarget(null);
  };

  const openRaiseQueryModal = (agentId) => {
    const rep = store.getAgentReferralReport(agentId);
    if (!rep) return;
    setRaiseQueryAgentId(agentId);
    const first = rep.borrowerRows[0];
    setQryBorrowerValue(first ? `${first.clientId}|${first.loanId}|${first.borrowerName}` : '');
    setQryIssue('');
    setQryDeadlineDays(3);
  };

  const submitRaiseQuery = (e) => {
    e.preventDefault();
    if (!raiseQueryAgentId || !qryBorrowerValue) return;
    const [clientId, loanId, borrowerName] = qryBorrowerValue.split('|');
    store.raiseAgentQuery({
      agentId: raiseQueryAgentId,
      clientId,
      loanId,
      borrowerName,
      issue: qryIssue,
      deadlineDays: qryDeadlineDays
    });
    setRaiseQueryAgentId(null);
  };

  const openUpdateQueryModal = (queryId) => {
    const q = (state.agentQueryLog || []).find(item => item.id === queryId);
    if (!q) return;
    setUpdateQueryId(queryId);
    setUqResponse(q.agentResponse || '');
    setUqPlan(q.actionPlan || '');
    setUqRemark(q.adminRemark || '');
    setUqStatus(q.status || 'Open');
  };

  const submitUpdateQuery = (e) => {
    e.preventDefault();
    if (!updateQueryId) return;
    store.updateAgentQuery({
      queryId: updateQueryId,
      agentResponse: uqResponse,
      actionPlan: uqPlan,
      adminRemark: uqRemark,
      status: uqStatus
    });
    setUpdateQueryId(null);
  };

  const openAddAgentModal = () => {
    setNewAgentName('');
    setNewAgentMobile('9843109922');
    setNewAgentPassword('Dream@2026');
    setNewAgentSectors([]);
    setShowAddAgentModal(true);
  };

  const submitNewAgent = (e) => {
    e.preventDefault();
    try {
      store.addAgent({ name: newAgentName, mobile: newAgentMobile, assignedSectors: newAgentSectors });
      setShowAddAgentModal(false);
      alert(`Agent ${newAgentName} created successfully!`);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const openAddSectorModal = () => {
    setNewSecName('');
    setNewSecLocality('');
    setNewSecAgent(state.agents.find(a => a.status === 'Active')?.id || 'AGT-01');
    setShowAddSectorModal(true);
  };

  const submitNewSector = (e) => {
    e.preventDefault();
    try {
      store.addSector({ name: newSecName, locality: newSecLocality, defaultAgentId: newSecAgent });
      setShowAddSectorModal(false);
      alert(`Centre "${newSecName}" added successfully!`);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const openAddCycleModal = () => {
    setNewCycName('');
    setNewCycP('');
    setNewCycI('');
    setNewCycW('');
    setNewCycWeeklyEmi('');
    setNewCycDesc('');
    setShowAddCycleModal(true);
  };

  const submitNewCycle = (e) => {
    e.preventDefault();
    try {
      store.addLoanCycle({
        name: newCycName,
        principal: newCycP,
        interest: newCycI,
        tenureWeeks: newCycW,
        weeklyEmi: newCycWeeklyEmi,
        description: newCycDesc
      });
      setShowAddCycleModal(false);
      alert(`Loan Cycle "${newCycName}" created successfully!`);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const pendingCount = state.pendingLoanRequests.filter(r => r.status === 'Pending Approval').length;
  const tabs = [
    { id: 'overview', label: 'Executive KPI Dashboard' },
    { id: 'approvals', label: 'Loan Approvals' },
    { id: 'reports', label: 'Company Reports' },
    { id: 'agents', label: 'Collection Agents' },
    { id: 'sectors', label: 'Centres & Localities' },
    { id: 'cycles', label: 'Loan Cycles' }
  ];

  const renderOverview = () => {
    const weeklyData = store.getWeeklyFinancialReport();
    const summary = weeklyData.summary;
    const activeLoans = state.loans.filter(l => l.status === 'Active');
    const totalDisbursed = activeLoans.reduce((sum, l) => sum + l.principal, 0);

    return (
      <div className="space-y-6">
        <div className="bg-[#202C24] text-white rounded-[20px] border border-[#496B50]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10 text-center">
          <div className="p-5 flex flex-col items-center justify-center">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Total Active Loans</div>
            <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">{activeLoans.length} Loans</p>
            <p className="text-xs text-[#B6C9B2] tabular-nums mt-1">
              Disbursed Capital: ₹{totalDisbursed.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="p-5 flex flex-col items-center justify-center">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Total Collections To Date</div>
            <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalCollected.toLocaleString('en-IN')}</p>
            <p className="text-xs text-[#B6C9B2] tabular-nums mt-1">
              Principal: ₹{summary.totalPrincipal.toLocaleString('en-IN')} · Interest: ₹{summary.totalInterest.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="p-5 flex flex-col items-center justify-center">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Outstanding Principal</div>
            <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</p>
          </div>

          <div className="p-5 flex flex-col items-center justify-center">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Outstanding Interest</div>
            <p className="text-2xl font-semibold text-white tabular-nums mt-1.5">₹{summary.totalOutstandingInterest.toLocaleString('en-IN')}</p>
          </div>
        </div>

        {pendingCount > 0 && (
          <div className="p-5 bg-[#E8EFE5] border border-[#B6C9B2] rounded-[12px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#E8EFE5] text-[#496B50] rounded-xl shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#202C24]">
                  {pendingCount} Loan Applications Awaiting Administrator Review
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSetTab('approvals')}
              className="px-4 py-2 bg-[#496B50] text-white rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
            >
              Review Queue →
            </button>
          </div>
        )}

        <div className="bg-white p-6 rounded-[12px] border border-[#B6C9B2]">
          <h3 className="text-base font-bold text-[#202C24] mb-4">Loan Cycle Portfolio Distribution</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                  <th className="py-3 px-3">Loan Cycle</th>
                  <th className="py-3 px-3">Principal</th>
                  <th className="py-3 px-3">Active Borrowers</th>
                  <th className="py-3 px-3">Principal Repaid</th>
                  <th className="py-3 px-3">Interest Paid</th>
                  <th className="py-3 px-3">Total Collections To Date</th>
                  <th className="py-3 px-3">Outstanding Principal</th>
                  <th className="py-3 px-3">Outstanding Interest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {weeklyData.cyclesData.map(c => (
                  <tr key={c.cycleId}>
                    <td className="py-3 px-3 font-bold text-[#202C24]">{c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                    <td className="py-3 px-3 tabular-nums font-bold">₹{c.principalAmount}</td>
                    <td className="py-3 px-3">{c.activeClients}</td>
                    <td className="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹{c.totalEmiCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹{c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 tabular-nums text-[#B93822] font-bold">₹{c.outstandingInterest.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderApprovals = () => {
    const pending = state.pendingLoanRequests.filter(r => r.status === 'Pending Approval');

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#202C24]">Loan Request Approvals Queue</h3>
          </div>
          <span className="text-xs font-bold text-[#496B50] bg-[#E8EFE5] px-3 py-1.5 rounded-xl border border-[#B6C9B2]">
            Queue: {pending.length}
          </span>
        </div>

        {pending.length === 0 ? (
          <div className="bg-white rounded-[12px] p-12 text-center border border-[#B6C9B2] text-[#496B50] text-xs">
            <div className="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="font-bold text-[#202C24] text-sm">All Loan Applications Reviewed!</p>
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
                  <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-black">{req.clientName}</h4>
                      <p className="text-xs font-medium text-[#496B50] tabular-nums mt-0.5">
                        {req.cycleName.replace(/\s*\([^)]*\)/g, '')}: ₹{Number(req.principal).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <div className="text-xs font-bold text-black">Credit Score</div>
                      <div className="flex sm:justify-end items-baseline gap-2 mt-0.5">
                        <span className="text-lg font-semibold text-[#496B50] tabular-nums">{req.checklist?.creditScore || 780} / 900</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-[#E8EFE5]">
                    <div className="p-5 space-y-2.5">
                      <div className="text-xs font-semibold text-[#496B50]">Field Assessment</div>
                      <dl className="space-y-2 text-xs">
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
                            {req.sectorName === 'Pamban Fishing Village' ? 'Pamban' : req.sectorName}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-black font-bold shrink-0">Referral Agent</dt>
                          <dd className="text-[#496B50] font-medium text-right">{req.agentName}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="text-xs font-semibold text-[#496B50]">
                        Verification &amp; Field Visit
                      </div>
                      <dl className="space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                          <dt className="text-black font-bold shrink-0">Verification Status</dt>
                          <dd className="text-[#496B50] font-semibold">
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
                        <div className="pt-12">
                          <dt className="text-black font-bold">Field Note</dt>
                          <dd className="text-[#496B50] leading-relaxed mt-0.5">{noteText}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor={`disbMode_${req.id}`} className="text-[#496B50] font-medium">Disbursement Mode:</label>
                      <select
                        id={`disbMode_${req.id}`}
                        value={disbModes[req.id] || 'Direct Bank Transfer (NEFT)'}
                        onChange={e => setDisbModes(prev => ({ ...prev, [req.id]: e.target.value }))}
                        className="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 font-medium text-[#496B50]"
                      >
                        <option value="Direct Bank Transfer (NEFT)">Direct Bank Transfer (NEFT)</option>
                        <option value="Branch Cash Counter">Branch Cash Counter</option>
                        <option value="UPI Direct Payout">UPI Direct Payout</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => promptReject(req.id)}
                        className="px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#B93822] text-xs font-semibold rounded-[8px] cursor-pointer"
                      >
                        Reject Application
                      </button>
                      <button
                        type="button"
                        onClick={() => approveRequest(req.id)}
                        className="px-3.5 py-2 bg-[#496B50] text-white text-xs font-semibold rounded-[8px] tabular-nums cursor-pointer"
                      >
                        Sanction Loan
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderReports = () => {
    const report = store.getCompanyFinancialReport(selectedReportMonth);
    const summary = report.summary;
    const cm = report.currentMonth;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#202C24]">Company Reports</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Print Report</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-[#202C24]">Company Portfolio</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left whitespace-nowrap">Cycle</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Active</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Closed</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Accounts</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Disbursed</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Principal Recovered</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Interest Earned</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Total Recovered</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Out. Principal</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Out. Interest</th>
                  <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Total Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.cyclesData.map(c => (
                  <tr key={c.cycleId}>
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                      {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">{c.activeClients}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#496B50]">{c.closedClients}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{c.totalAccounts}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.totalDisbursed.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalEmiCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingInterest.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{c.totalOutstanding.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.activeLoansCount}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">{summary.closedLoansCount}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.totalLoansCount}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalDisbursed.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalInterest.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingInterest.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.grandTotalOutstanding.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-[#202C24]">Monthly Portfolio</h4>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="reportMonthSelect" className="text-[#496B50] font-medium">Month</label>
              <select
                id="reportMonthSelect"
                value={report.selectedMonth}
                onChange={e => setSelectedReportMonth(e.target.value)}
                className="bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 font-medium text-[#202C24]"
              >
                {report.availableMonths.map(m => (
                  <option key={m} value={m}>{formatMonthLabel(m)} ({m})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Cycle</th>
                  <th className="py-3 px-3 text-right">Disbursed</th>
                  <th className="py-3 px-3 text-right">Principal Collected</th>
                  <th className="py-3 px-3 text-right">Interest Earned</th>
                  <th className="py-3 pl-3 pr-6 text-right">Total Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.currentMonthCycles.map(c => (
                  <tr key={c.cycleId}>
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                      {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.disbursedAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                    <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalCollected.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.disbursedAmount.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.totalPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalInterest.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalCollected.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-[#202C24]">Closed Accounts</h4>
            <span className="text-xs text-[#496B50] tabular-nums font-medium">{report.closedAccounts.length} Accounts</span>
          </div>
          {report.closedAccounts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#496B50]">No closed loan accounts recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                    <th className="py-3 pl-6 pr-3 text-left">Loan ID</th>
                    <th className="py-3 px-3 text-left">Borrower</th>
                    <th className="py-3 px-3 text-left">Centre</th>
                    <th className="py-3 px-3 text-left">Closed On</th>
                    <th className="py-3 px-3 text-right">Principal</th>
                    <th className="py-3 px-3 text-right">Interest</th>
                    <th className="py-3 pl-3 pr-6 text-right">Total Settled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5]">
                  {report.closedAccounts.map(acc => (
                    <tr key={acc.loanId}>
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24] tabular-nums">{acc.loanId}</div>
                        <div className="text-[11px] text-[#496B50]">{acc.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24]">{acc.clientName}</div>
                        <div className="text-[11px] text-[#496B50] tabular-nums">{acc.mobile}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-medium text-[#202C24]">{acc.sectorName}</div>
                        <div className="text-[11px] text-[#496B50]">{acc.agentName}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                        {formatShortDate(acc.closureDate)}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                        ₹{acc.paidPrincipal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                        ₹{acc.paidInterest.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                        ₹{acc.totalPaidAmount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderAgentReport = (agentId) => {
    const rep = store.getAgentReferralReport(agentId);
    if (!rep) return null;

    const { agent, assignedCentreNames, kpis, borrowerRows, ageingBuckets, monthlyTrend, isAutoFlagged, flagReasons, fairness, queryLog } = rep;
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
      { label: '60+d', value: ageingBuckets['60+'] }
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
            className="px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs font-semibold rounded-[8px] cursor-pointer"
          >
            ← Collection Agents
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] cursor-pointer"
          >
            Print Report
          </button>
        </div>

        <div className="rounded-[20px] border border-[#B6C9B2] overflow-hidden bg-white">
          <div className="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-xl font-semibold text-white">{agent.name}</h3>
                <span className="text-xs text-[#B6C9B2] tabular-nums">{agent.id}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/10 text-[#B6C9B2]">{agent.status}</span>
                {isAutoFlagged && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#B93822] text-white">Review Flagged</span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#B6C9B2]">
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
            <div className="text-left sm:text-right text-xs text-[#B6C9B2]">
              <div>
                Centre Avg On-Time: <strong className="text-white tabular-nums">{fairness.centreAvgOnTimePct}%</strong>
              </div>
              {isAutoFlagged && <div className="mt-1 text-[11px] text-[#B6C9B2]">{flagReasons[0]}</div>}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#E8EFE5]">
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Referred</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.borrowersReferred}</p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Active Loans</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.activeLoans}</p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Disbursed</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">₹{kpis.totalDisbursed.toLocaleString('en-IN')}</p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">On-Time EMI</div>
              <p className="text-xl font-semibold text-[#496B50] tabular-nums mt-1">{kpis.onTimePct}%</p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Overdue</div>
              <p className="text-xl font-semibold text-[#202C24] tabular-nums mt-1">{kpis.overdueBorrowersCount}</p>
              <p className="text-[11px] text-[#496B50] tabular-nums">₹{kpis.totalOverdueAmount.toLocaleString('en-IN')}</p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">PAR 30 / 60 / 90</div>
              <p className="text-sm font-semibold text-[#202C24] tabular-nums mt-1.5">
                {kpis.par.par30Pct}% · {kpis.par.par60Pct}% · {kpis.par.par90Pct}%
              </p>
            </div>
            <div className="p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Defaulted</div>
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
                  <div key={b.label} className="grid grid-cols-12 items-center gap-3 text-xs">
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
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={agentReportFilters.status}
                onChange={e => setAgentReportFilters(prev => ({ ...prev, status: e.target.value }))}
                className="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]"
              >
                {['All', 'On track', 'Late'].map(st => (
                  <option key={st} value={st}>Status: {st}</option>
                ))}
              </select>
              <select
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
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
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
                        <div className="text-[11px] text-[#496B50]">{r.sectorName}</div>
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
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadge(r.status)}`}>{r.status}</span>
                        {r.reasonCode && r.reasonCode !== 'None' && (
                          <div className="text-[10px] text-[#496B50] mt-0.5">{r.reasonCode}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="tabular-nums font-medium text-[#202C24]">{formatShortDate(r.lastFollowUpDate)}</div>
                        <div className="text-[11px] text-[#496B50] truncate">{r.lastFollowUpNote}</div>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openFollowUpModal(agent.id, r.clientId, r.loanId, r.borrowerName)}
                          className="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-[11px] font-medium cursor-pointer"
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
              onClick={() => openRaiseQueryModal(agent.id)}
              className="px-3 py-1.5 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] cursor-pointer"
            >
              + Raise Query
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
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
                        <div className="text-[10px] text-[#496B50]">Due: {formatShortDate(q.deadlineDate)}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24]">{q.borrowerName}</div>
                        <div className="text-[11px] text-[#496B50] tabular-nums">{q.loanId}</div>
                      </td>
                      <td className="py-3.5 px-3 text-[#202C24] max-w-xs">{q.issue}</td>
                      <td className="py-3.5 px-3 text-[#496B50] max-w-xs">
                        {q.agentResponse ? `${q.agentResponse}${q.actionPlan ? ` · ${q.actionPlan}` : ''}` : 'Awaiting response'}
                      </td>
                      <td className="py-3.5 px-3 text-[#496B50] max-w-xs">{q.adminRemark || '-'}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${queryStatusBadge(q.status)}`}>{q.status}</span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openUpdateQueryModal(q.id)}
                          className="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-[11px] font-medium cursor-pointer"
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
  };

  const renderAgents = () => {
    if (selectedAgentReportId) {
      return renderAgentReport(selectedAgentReportId);
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#202C24]">Collection Agents Management</h3>
          </div>
          <button
            type="button"
            onClick={openAddAgentModal}
            className="px-4 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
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
                        <span className={`text-xs font-medium ${isActive ? 'text-[#496B50]' : 'text-[#B93822]'}`}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#496B50] tabular-nums">
                        <span className="font-medium text-[#202C24]">{agent.id}</span>
                        <span>{agent.mobile}</span>
                        <span className="truncate">{agent.email}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-[#496B50]">Collections</div>
                      <p className="text-lg font-semibold text-[#202C24] tabular-nums mt-0.5">
                        ₹{agent.totalCollections?.toLocaleString('en-IN') || 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[#E8EFE5] border-y border-[#E8EFE5]">
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-[#496B50]">On-time EMI</div>
                      <p className={`text-sm font-semibold tabular-nums mt-1 ${onTimeTone}`}>{onTimePct}%</p>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-[#496B50]">Overdue</div>
                      <p className={`text-sm font-semibold tabular-nums mt-1 ${overdueTone}`}>
                        {overdueCount} {overdueCount === 1 ? 'borrower' : 'borrowers'}
                      </p>
                    </div>
                    <div className="px-5 py-3.5">
                      <div className="text-xs text-[#496B50]">Assigned Centres</div>
                      <p className="text-xs font-medium text-[#202C24] mt-1 leading-snug">{centreLabel}</p>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#496B50] min-w-0 flex-1">
                    {!isActive && agent.deactivatedReason
                      ? agent.deactivatedReason
                      : `Joined ${formatShortDate(agent.joinedDate)}`}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => viewAgentReport(agent.id)}
                      className="px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-[#202C24] text-white cursor-pointer"
                    >
                      View Report
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAgentStatus(agent.id)}
                      className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-white border border-[#B6C9B2] cursor-pointer ${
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
  };

  const renderSectors = () => (
    <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#202C24]">Centres &amp; Coastal Localities</h3>
        <button
          type="button"
          onClick={openAddSectorModal}
          className="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] cursor-pointer"
        >
          + Add Centre
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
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
                    <div className="text-[11px] text-[#496B50]">{sector.locality}</div>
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

  const renderCycles = () => (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#202C24]">Loan Cycles Configuration</h3>
        </div>
        <button
          type="button"
          onClick={openAddCycleModal}
          className="px-4 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <span>+ Add Custom Cycle</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.loanCycles.map(cycle => (
          <div key={cycle.id} className="bg-white rounded-[20px] p-6 border border-[#B6C9B2]">
            <h4 className="text-xl font-semibold text-[#202C24]">{cycle.name}</h4>

            <div className="grid grid-cols-2 gap-3 mt-4 p-4 bg-[#E8EFE5]/70 rounded-[12px] border border-[#E8EFE5] text-xs">
              <div>
                <span className="text-[#496B50] font-medium">Principal:</span>
                <p className="text-lg font-semibold text-[#202C24] tabular-nums">₹{cycle.principal.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Total Interest:</span>
                <p className="text-lg font-semibold text-[#496B50] tabular-nums">₹{cycle.interest.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Total Repayable:</span>
                <p className="text-lg font-semibold text-[#496B50] tabular-nums">₹{cycle.totalRepayable.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Weekly EMI:</span>
                <p className="text-lg font-semibold text-[#202C24] tabular-nums">₹{cycle.weeklyEmi}/wk</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const raiseQueryReport = raiseQueryAgentId ? store.getAgentReferralReport(raiseQueryAgentId) : null;
  const updateQueryItem = updateQueryId ? (state.agentQueryLog || []).find(item => item.id === updateQueryId) : null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-[#202C24] tracking-tight">Executive KPI Dashboard</h2>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-6 border-b border-[#B6C9B2] pb-3">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSetTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === tab.id ? 'bg-[#202C24] text-white' : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div id="adminTabContent">
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'approvals' && renderApprovals()}
        {activeTab === 'reports' && renderReports()}
        {activeTab === 'agents' && renderAgents()}
        {activeTab === 'sectors' && renderSectors()}
        {activeTab === 'cycles' && renderCycles()}
      </div>

      {followUpTarget && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setFollowUpTarget(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-sm font-semibold text-[#202C24]">Log Follow-Up · {followUpTarget.borrowerName}</h3>
              <button type="button" onClick={() => setFollowUpTarget(null)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>
            <form onSubmit={submitFollowUp} className="space-y-3">
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Follow-Up Type</label>
                <select value={fuType} onChange={e => setFuType(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  <option value="Call">Phone Call</option>
                  <option value="Home Visit">Home Visit</option>
                  <option value="Promise to Pay">Promise to Pay</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Reason Code</label>
                <select value={fuReason} onChange={e => setFuReason(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  <option value="None">None / On Track</option>
                  <option value="Medical">Medical</option>
                  <option value="Flood">Flood / Weather</option>
                  <option value="Job Loss">Job Loss</option>
                  <option value="Wilful Default">Wilful Default</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Outcome / Notes *</label>
                <textarea
                  required
                  rows={3}
                  value={fuOutcome}
                  onChange={e => setFuOutcome(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="Record call/visit outcome and promise-to-pay date..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFollowUpTarget(null)} className="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-sm font-semibold text-[#202C24]">Raise Formal Query · {raiseQueryReport.agent.name}</h3>
              <button type="button" onClick={() => setRaiseQueryAgentId(null)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>
            <form onSubmit={submitRaiseQuery} className="space-y-3">
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Borrower &amp; Loan</label>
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
                <label className="block font-medium text-[#202C24] mb-1">Issue Details *</label>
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
                <label className="block font-medium text-[#202C24] mb-1">Response Deadline (Working Days)</label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={qryDeadlineDays}
                  onChange={e => setQryDeadlineDays(Number(e.target.value || 3))}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2 tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRaiseQueryAgentId(null)} className="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#202C24] text-white rounded-[8px] font-semibold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-sm font-semibold text-[#202C24]">Query Decision · {updateQueryItem.borrowerName}</h3>
              <button type="button" onClick={() => setUpdateQueryId(null)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>
            <form onSubmit={submitUpdateQuery} className="space-y-3">
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Agent&apos;s Written Response</label>
                <textarea rows={2} value={uqResponse} onChange={e => setUqResponse(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" />
              </div>
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Action Plan</label>
                <input
                  type="text"
                  value={uqPlan}
                  onChange={e => setUqPlan(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="e.g. Home visit & promise-to-pay date"
                />
              </div>
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Admin Remark</label>
                <textarea rows={2} value={uqRemark} onChange={e => setUqRemark(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" />
              </div>
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Decision Status</label>
                <select value={uqStatus} onChange={e => setUqStatus(e.target.value)} className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                  {['Open', 'Resolved', 'Escalated'].map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setUpdateQueryId(null)} className="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add New Agent</h3>
              <button type="button" onClick={() => setShowAddAgentModal(false)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewAgent} className="space-y-3">
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Agent Full Name *</label>
                <input
                  type="text"
                  required
                  value={newAgentName}
                  onChange={e => setNewAgentName(e.target.value)}
                  placeholder="e.g. Anandha Kumar"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Mobile Number (Login ID) *</label>
                <input
                  type="tel"
                  required
                  value={newAgentMobile}
                  onChange={e => setNewAgentMobile(e.target.value)}
                  placeholder="10-digit phone"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Initial Password *</label>
                <input
                  type="password"
                  required
                  value={newAgentPassword}
                  onChange={e => setNewAgentPassword(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Assigned Centres</label>
                <div className="space-y-1.5 p-2 bg-[#E8EFE5]/70 rounded-xl border border-[#B6C9B2] max-h-32 overflow-y-auto">
                  {state.sectors.map(s => (
                    <label key={s.id} className="flex items-center gap-2 text-[11px]">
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

              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddAgentModal(false)} className="px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-[#202C24] text-white rounded-xl font-bold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Centre</h3>
              <button type="button" onClick={() => setShowAddSectorModal(false)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewSector} className="space-y-3">
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Centre Name *</label>
                <input
                  type="text"
                  required
                  value={newSecName}
                  onChange={e => setNewSecName(e.target.value)}
                  placeholder="e.g. Olaikuda Beach Village"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Locality Description</label>
                <input
                  type="text"
                  value={newSecLocality}
                  onChange={e => setNewSecLocality(e.target.value)}
                  placeholder="e.g. North East Coastline"
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Default Field Agent</label>
                <select
                  value={newSecAgent}
                  onChange={e => setNewSecAgent(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                >
                  {state.agents
                    .filter(a => a.status === 'Active')
                    .map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.id})</option>
                    ))}
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddSectorModal(false)} className="px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-[#202C24] text-white rounded-xl font-bold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Custom Cycle</h3>
              <button type="button" onClick={() => setShowAddCycleModal(false)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>

            <form onSubmit={submitNewCycle} className="space-y-3">
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Cycle Name *</label>
                <input
                  type="text"
                  required
                  value={newCycName}
                  onChange={e => setNewCycName(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#202C24] mb-1">Principal (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycP}
                    onChange={e => setNewCycP(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#202C24] mb-1">Interest (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newCycI}
                    onChange={e => setNewCycI(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#202C24] mb-1">Tenure (weeks) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycW}
                    onChange={e => setNewCycW(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#202C24] mb-1">Weekly EMI (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCycWeeklyEmi}
                    onChange={e => setNewCycWeeklyEmi(e.target.value)}
                    className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newCycDesc}
                  onChange={e => setNewCycDesc(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddCycleModal(false)} className="px-4 py-2 border rounded-xl text-[#496B50] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-[#202C24] text-white rounded-xl font-bold cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
