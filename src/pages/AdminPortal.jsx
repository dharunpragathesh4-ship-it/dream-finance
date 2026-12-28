import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import AdminOverviewTab from '../components/admin/AdminOverviewTab.jsx';
import AdminApprovalsTab from '../components/admin/AdminApprovalsTab.jsx';
import AdminReportsTab from '../components/admin/AdminReportsTab.jsx';
import AdminAgentsTab from '../components/admin/AdminAgentsTab.jsx';
import AdminSectorsTab from '../components/admin/AdminSectorsTab.jsx';
import AdminCyclesTab from '../components/admin/AdminCyclesTab.jsx';
import AdminModals from '../components/admin/AdminModals.jsx';

export default function AdminPortal() {
  const { state, store, showToast } = useApp();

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

  const acceptRequest = (requestId) => {
    const disbMode = disbModes[requestId] || 'Direct Bank Transfer (NEFT)';
    try {
      const req = store.acceptLoanRequest(requestId, disbMode);
      showToast(
        `Request ${req.id} accepted! Sent to ${req.agentName} for disbursement via ${disbMode}.`,
        'success'
      );
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  };

  const approveRequest = (requestId) => {
    const disbMode = disbModes[requestId] || 'Direct Bank Transfer (NEFT)';
    const ref = `DISB-RMS-${Date.now().toString().slice(-4)}`;
    try {
      const loan = store.approveLoanRequest(requestId, disbMode, ref);
      showToast(
        `Disbursed! ₹${loan.principal.toLocaleString('en-IN')} disbursed to ${loan.clientName} on ${loan.disbursedDate} via ${loan.disbursementMode} (Ref: ${ref}).`,
        'success'
      );
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
    }
  };

  const promptReject = (requestId) => {
    const reason = prompt('Enter mandatory rejection reason for this loan request:');
    if (!reason) return;
    try {
      store.rejectLoanRequest(requestId, reason);
      showToast('Loan request rejected and recorded in audit log.', 'info');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'error');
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
      outcome: fuOutcome,
    });
    setFollowUpTarget(null);
    showToast('Follow-up logged successfully.', 'success');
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
      deadlineDays: qryDeadlineDays,
    });
    setRaiseQueryAgentId(null);
    showToast('Formal query issued to agent.', 'success');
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
      status: uqStatus,
    });
    setUpdateQueryId(null);
    showToast('Query decision saved.', 'success');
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
      showToast(`Agent ${newAgentName} created successfully!`, 'success');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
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
      showToast(`Centre "${newSecName}" added successfully!`, 'success');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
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
        description: newCycDesc,
      });
      setShowAddCycleModal(false);
      showToast(`Loan Cycle "${newCycName}" created successfully!`, 'success');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const pendingApprovals = state.pendingLoanRequests.filter(r =>
    ['Pending Approval', 'Awaiting Agent Disbursement', 'Pending Admin Verification'].includes(r.status)
  );
  const tabs = [
    { id: 'overview', label: 'Executive KPI Dashboard' },
    { id: 'approvals', label: 'Loan Approvals' },
    { id: 'reports', label: 'Company Reports' },
    { id: 'agents', label: 'Collection Agents' },
    { id: 'sectors', label: 'Centres & Localities' },
    { id: 'cycles', label: 'Loan Cycles' },
  ];

  const raiseQueryReport = raiseQueryAgentId ? store.getAgentReferralReport(raiseQueryAgentId) : null;
  const updateQueryItem = updateQueryId ? (state.agentQueryLog || []).find(item => item.id === updateQueryId) : null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-semibold text-[#202C24] tracking-tight">Executive KPI Dashboard</h2>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mb-6 border-b border-[#B6C9B2] pb-3 no-print">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSetTab(tab.id)}
            className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold text-center transition-all cursor-pointer ${
              activeTab === tab.id ? 'bg-[#202C24] text-white' : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <AdminOverviewTab
          state={state}
          store={store}
          pendingCount={pendingApprovals.length}
          onNavigateTab={handleSetTab}
        />
      )}

      {activeTab === 'approvals' && (
        <AdminApprovalsTab
          pending={pendingApprovals}
          disbModes={disbModes}
          setDisbModes={setDisbModes}
          onAccept={acceptRequest}
          onApprove={approveRequest}
          onReject={promptReject}
        />
      )}

      {activeTab === 'reports' && (
        <AdminReportsTab
          state={state}
          store={store}
          selectedReportMonth={selectedReportMonth}
          setSelectedReportMonth={setSelectedReportMonth}
          showToast={showToast}
        />
      )}

      {activeTab === 'agents' && (
        <AdminAgentsTab
          state={state}
          store={store}
          selectedAgentReportId={selectedAgentReportId}
          setSelectedAgentReportId={setSelectedAgentReportId}
          agentReportFilters={agentReportFilters}
          setAgentReportFilters={setAgentReportFilters}
          onOpenAddAgentModal={openAddAgentModal}
          onToggleAgentStatus={toggleAgentStatus}
          onOpenFollowUpModal={openFollowUpModal}
          onOpenRaiseQueryModal={openRaiseQueryModal}
          onOpenUpdateQueryModal={openUpdateQueryModal}
        />
      )}

      {activeTab === 'sectors' && (
        <AdminSectorsTab state={state} onOpenAddSectorModal={openAddSectorModal} />
      )}

      {activeTab === 'cycles' && (
        <AdminCyclesTab state={state} onOpenAddCycleModal={openAddCycleModal} />
      )}

      <AdminModals
        state={state}
        followUpTarget={followUpTarget}
        setFollowUpTarget={setFollowUpTarget}
        fuType={fuType}
        setFuType={setFuType}
        fuReason={fuReason}
        setFuReason={setFuReason}
        fuOutcome={fuOutcome}
        setFuOutcome={setFuOutcome}
        submitFollowUp={submitFollowUp}
        raiseQueryReport={raiseQueryReport}
        setRaiseQueryAgentId={setRaiseQueryAgentId}
        qryBorrowerValue={qryBorrowerValue}
        setQryBorrowerValue={setQryBorrowerValue}
        qryIssue={qryIssue}
        setQryIssue={setQryIssue}
        qryDeadlineDays={qryDeadlineDays}
        setQryDeadlineDays={setQryDeadlineDays}
        submitRaiseQuery={submitRaiseQuery}
        updateQueryItem={updateQueryItem}
        setUpdateQueryId={setUpdateQueryId}
        uqResponse={uqResponse}
        setUqResponse={setUqResponse}
        uqPlan={uqPlan}
        setUqPlan={setUqPlan}
        uqRemark={uqRemark}
        setUqRemark={setUqRemark}
        uqStatus={uqStatus}
        setUqStatus={setUqStatus}
        submitUpdateQuery={submitUpdateQuery}
        showAddAgentModal={showAddAgentModal}
        setShowAddAgentModal={setShowAddAgentModal}
        newAgentName={newAgentName}
        setNewAgentName={setNewAgentName}
        newAgentMobile={newAgentMobile}
        setNewAgentMobile={setNewAgentMobile}
        newAgentPassword={newAgentPassword}
        setNewAgentPassword={setNewAgentPassword}
        newAgentSectors={newAgentSectors}
        setNewAgentSectors={setNewAgentSectors}
        submitNewAgent={submitNewAgent}
        showAddSectorModal={showAddSectorModal}
        setShowAddSectorModal={setShowAddSectorModal}
        newSecName={newSecName}
        setNewSecName={setNewSecName}
        newSecLocality={newSecLocality}
        setNewSecLocality={setNewSecLocality}
        newSecAgent={newSecAgent}
        setNewSecAgent={setNewSecAgent}
        submitNewSector={submitNewSector}
        showAddCycleModal={showAddCycleModal}
        setShowAddCycleModal={setShowAddCycleModal}
        newCycName={newCycName}
        setNewCycName={setNewCycName}
        newCycP={newCycP}
        setNewCycP={setNewCycP}
        newCycI={newCycI}
        setNewCycI={setNewCycI}
        newCycW={newCycW}
        setNewCycW={setNewCycW}
        newCycWeeklyEmi={newCycWeeklyEmi}
        setNewCycWeeklyEmi={setNewCycWeeklyEmi}
        newCycDesc={newCycDesc}
        setNewCycDesc={setNewCycDesc}
        submitNewCycle={submitNewCycle}
      />
    </div>
  );
}
