import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import AgentCollectionsTab from '../components/agent/AgentCollectionsTab.jsx';
import AgentOverdueTab from '../components/agent/AgentOverdueTab.jsx';
import AgentDisbursementsTab from '../components/agent/AgentDisbursementsTab.jsx';
import AgentNewLoanTab, { QUESTIONNAIRE_SECTIONS } from '../components/agent/AgentNewLoanTab.jsx';
import AgentActiveClientsTab from '../components/agent/AgentActiveClientsTab.jsx';
import AgentReferralReportTab from '../components/agent/AgentReferralReportTab.jsx';
import AgentCashReconTab from '../components/agent/AgentCashReconTab.jsx';
import AgentDayByDayReportTab from '../components/agent/AgentDayByDayReportTab.jsx';
import AgentPendingReportTab from '../components/agent/AgentPendingReportTab.jsx';
import AgentExpensesTab from '../components/agent/AgentExpensesTab.jsx';
import AgentModals from '../components/agent/AgentModals.jsx';

function getInitialDenoms(weeklyEmi) {
  const base = { 500: 0, 200: 0, 100: 0, 50: 0, 20: 0, 10: 0, coins: 0 };
  if (weeklyEmi === 875) {
    return { ...base, 500: 1, 200: 1, 100: 1, 50: 1, 20: 1, coins: 5 };
  }
  if (weeklyEmi === 1100) {
    return { ...base, 500: 2, 100: 1 };
  }
  return base;
}

export default function AgentPortal() {
  const {
    auth,
    state,
    store,
    agentSection,
    agentTab,
    setAgentTab,
    openReceiptModal,
    showToast,
  } = useApp();

  const loggedInAgentId = auth?.currentUser?.profileId || auth?.currentUser?.id;
  const [currentAgentId] = useState(() =>
    state.agents.some(a => a.id === loggedInAgentId) ? loggedInAgentId : (state.agents[0]?.id || 'AGT-01')
  );
  const [showAllCentres, setShowAllCentres] = useState(false);
  const [selectedSectorId, setSelectedSectorId] = useState('ALL');
  const [referralFilters, setReferralFilters] = useState({ status: 'All', centre: 'All' });

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectAmount, setCollectAmount] = useState(0);
  const [collectMaxAmount, setCollectMaxAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [denoms, setDenoms] = useState(getInitialDenoms(875));
  const [upiTxnId, setUpiTxnId] = useState('');
  const [agentAck, setAgentAck] = useState(false);

  const [npTarget, setNpTarget] = useState(null);
  const [npReason, setNpReason] = useState('');
  const [npFollowUp, setNpFollowUp] = useState('');
  const [npRemarks, setNpRemarks] = useState('');

  const [showAddSectorModal, setShowAddSectorModal] = useState(false);
  const [newSecName, setNewSecName] = useState('');
  const [newSecLocality, setNewSecLocality] = useState('');
  const [newSecAgent, setNewSecAgent] = useState('AGT-01');

  const [respondQueryId, setRespondQueryId] = useState(null);
  const [agRespText, setAgRespText] = useState('');
  const [agRespPlan, setAgRespPlan] = useState('');

  const [wizName, setWizName] = useState('');
  const [wizMobile, setWizMobile] = useState('9842');
  const [wizVerificationStatus, setWizVerificationStatus] = useState('Verified (Offline)');
  const [wizSector, setWizSector] = useState(state.sectors[0]?.id || 'SEC-01');
  const [wizAddress, setWizAddress] = useState('');
  const [wizOccupation, setWizOccupation] = useState('');
  const [wizCycle, setWizCycle] = useState(state.loanCycles[0]?.id || 'CYCLE-A');
  const [wizInitialAmount, setWizInitialAmount] = useState(12500);
  const [wizVisitDate, setWizVisitDate] = useState(new Date().toISOString().substring(0, 10));
  const [wizNotes, setWizNotes] = useState('Conducted physical residence inspection. Household livelihood verified with genuine daily cash flow. Recommended for approval.');
  const [wizCheckedMap, setWizCheckedMap] = useState({});
  const [wizAnswersMap, setWizAnswersMap] = useState({});
  const [wizCertify, setWizCertify] = useState(true);

  const agent = state.agents.find(a => a.id === currentAgentId) || state.agents[0];

  const openCollectModal = (loanId, weekNumber) => {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) {
      showToast('Loan not found', 'error');
      return;
    }
    const inst = (loan.schedule || []).find(s => s.week === Number(weekNumber));
    const emiTotal = Number(inst?.emi ?? inst?.amount ?? loan.weeklyEmi ?? 0);
    const alreadyPaid = inst?.status === 'Paid' ? emiTotal : Number(inst?.paidAmount || 0);
    const remainingDue = Math.max(0, emiTotal - alreadyPaid);

    setCollectTarget({ loanId, weekNumber });
    setCollectAmount(remainingDue);
    setCollectMaxAmount(remainingDue);
    setPaymentMode('Cash');
    setDenoms(getInitialDenoms(remainingDue));
    setUpiTxnId('');
    setAgentAck(false);
  };

  const openNonPaymentModal = (loanId, weekNumber) => {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return;
    setNpTarget({ loanId, weekNumber });
    setNpReason('Family emergency / unexpected expense');
    setNpFollowUp(store.calculateNextWeeklyDate(new Date().toISOString().substring(0, 10), 3));
    setNpRemarks('');
  };

  const openRespondQueryModal = (queryId) => {
    const q = (state.agentQueryLog || []).find(item => item.id === queryId);
    if (!q) return;
    setRespondQueryId(queryId);
    setAgRespText(q.agentResponse || '');
    setAgRespPlan(q.actionPlan || '');
  };

  const openAddSectorModal = () => {
    setNewSecName('');
    setNewSecLocality('');
    setNewSecAgent(currentAgentId);
    setShowAddSectorModal(true);
  };

  const denomTotal =
    500 * Number(denoms[500] || 0) +
    200 * Number(denoms[200] || 0) +
    100 * Number(denoms[100] || 0) +
    50 * Number(denoms[50] || 0) +
    20 * Number(denoms[20] || 0) +
    10 * Number(denoms[10] || 0) +
    Number(denoms.coins || 0);

  const handleCollectionSubmit = (e) => {
    e.preventDefault();
    if (!collectTarget) return;
    const refId =
      paymentMode === 'Cash'
        ? `CASH-REC-${Date.now().toString().slice(-4)}`
        : upiTxnId.trim() || `UPI/${Date.now().toString().slice(-6)}`;

    try {
      const receipt = store.recordCollection({
        loanId: collectTarget.loanId,
        weekNumber: collectTarget.weekNumber,
        mode: paymentMode,
        denominations: paymentMode === 'Cash' ? denoms : null,
        referenceId: refId,
        agentId: currentAgentId,
        amount: Number(collectAmount),
      });
      setCollectTarget(null);
      openReceiptModal(receipt.receiptNumber);
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleNonPaymentSubmit = (e) => {
    e.preventDefault();
    if (!npTarget) return;
    try {
      store.recordNonPayment({
        loanId: npTarget.loanId,
        weekNumber: npTarget.weekNumber,
        reason: npReason,
        followUpDate: npFollowUp,
        remarks: npRemarks,
        agentId: currentAgentId,
      });
      setNpTarget(null);
      showToast(`Non-payment acknowledged. Follow-up scheduled for ${npFollowUp}.`, 'info');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleNewSectorSubmit = (e) => {
    e.preventDefault();
    try {
      store.addSector({ name: newSecName, locality: newSecLocality, defaultAgentId: newSecAgent });
      setShowAddSectorModal(false);
      showToast(`Centre "${newSecName}" added successfully!`, 'success');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleRespondQuerySubmit = (e) => {
    e.preventDefault();
    if (!respondQueryId) return;
    store.updateAgentQuery({
      queryId: respondQueryId,
      agentResponse: agRespText,
      actionPlan: agRespPlan,
    });
    setRespondQueryId(null);
    showToast('Query response submitted.', 'success');
  };

  const handleNewLoanSubmit = (e) => {
    e.preventDefault();
    const allQuestions = QUESTIONNAIRE_SECTIONS.flatMap(s => s.questions);
    const verifiedCount = allQuestions.filter(q => Boolean(wizCheckedMap[q.id])).length;
    const residenceAnswer = (wizAnswersMap['1_4'] || '').trim() || 'Verified during field intake';
    const incomeAnswer = (wizAnswersMap['3_3'] || '').trim() || '₹18,000 / month';
    const guarantorAnswer = (wizAnswersMap['5_3'] || '').trim() || 'Guarantor contacts verified';

    try {
      const newReq = store.submitLoanRequest({
        clientData: {
          name: wizName,
          mobile: wizMobile,
          sectorId: wizSector,
          address: wizAddress,
          occupation: wizOccupation,
          cycleId: wizCycle,
          principal: wizCycle === 'CYCLE-A' ? Number(wizInitialAmount) : undefined,
          householdMonthlyIncome: 18000,
          residenceYears: 5,
        },
        checklist: {
          residenceStability: residenceAnswer,
          houseOwnership: 'Verified Residential Premises',
          occupationStability: wizOccupation,
          householdIncome: incomeAnswer,
          familySupport: 'Confirmed by household visit',
          communityReferences: guarantorAnswer,
          pastCreditRecord: 'No default record',
          questionnaireVerified: `${verifiedCount} / ${allQuestions.length} items verified`,
          creditScore: 790,
          riskRating: 'Low Risk (Grade A)',
        },
        kyc: {
          documentStatus: wizVerificationStatus,
          verifiedAt: new Date().toISOString(),
        },
        visit: {
          visitDate: wizVisitDate,
          physicalLocationChecked: true,
          businessPremisesChecked: true,
          photographsAttached: ['site_visit_verified.jpg'],
          agentRecommendation: wizNotes,
          agentSignature: `Verified by ${currentAgentId}`,
        },
        agentId: currentAgentId,
      });

      showToast(`Loan Application ${newReq.id} for ${wizName} submitted to Administrator!`, 'success');
      setWizName('');
      setWizMobile('9842');
      setWizAddress('');
      setWizOccupation('');
      setWizCheckedMap({});
      setWizAnswersMap({});
      setAgentTab('collections');
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const activeTabCls = 'bg-[#496B50] text-white border border-[#496B50]';
  const inactiveTabCls = 'bg-white text-[#202C24] border border-[#B6C9B2]';
  const overdueLoansCount = state.loans.filter(l => {
    if (l.status !== 'Active') return false;
    if (!(agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)) return false;
    const todayStr = new Date().toISOString().slice(0, 10);
    return (l.schedule || []).some(
      s => s.status !== 'Paid' && (s.status === 'Missed' || (s.dueDate && s.dueDate < todayStr))
    );
  }).length;

  const pendingDisbursementsCount = (state.pendingLoanRequests || []).filter(
    r =>
      (r.agentId === agent.id || agent.assignedSectors.includes(r.sectorId)) &&
      r.status === 'Awaiting Agent Disbursement'
  ).length;

  const handleConfirmDisbursement = (requestId, disbursedDate, note) => {
    try {
      const req = store.submitAgentDisbursement(requestId, disbursedDate, note);
      showToast(
        `Disbursement for ${req.clientName} (${req.agentDisbursedDate}) sent to Admin for verification!`,
        'success'
      );
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error');
    }
  };

  const sectionTabs =
    agentSection === 'loans'
      ? [
          { id: 'collections', label: "Today's Collections & Centres" },
          { id: 'overdue', label: 'Overdue' },
          { id: 'disbursements', label: 'Disbursements' },
          { id: 'new_loan', label: 'New Loan Request' },
        ]
      : [
          { id: 'active_clients', label: 'Active Clients Report' },
          { id: 'day_by_day_report', label: 'Day-by-Day Collection Report' },
          { id: 'pending_report', label: 'Collection Pending Report' },
          { id: 'referral_report', label: 'My Referral Report' },
          { id: 'cash_recon', label: 'Daily Cash Reconciliation' },
          { id: 'expenses', label: 'Expenses' },
        ];

  const collectLoan = collectTarget ? state.loans.find(l => l.id === collectTarget.loanId) : null;
  const collectClient = collectLoan ? state.clients.find(c => c.id === collectLoan.clientId) || { name: collectLoan.clientName } : null;

  const npLoan = npTarget ? state.loans.find(l => l.id === npTarget.loanId) : null;
  const npClient = npLoan ? state.clients.find(c => c.id === npLoan.clientId) || { name: npLoan.clientName } : null;

  const respondQuery = respondQueryId ? (state.agentQueryLog || []).find(item => item.id === respondQueryId) : null;

  return (
    <div className="max-w-6xl mx-auto">
      <section className="loan-card mb-6" aria-label="Agent summary">
        <div className="loan-card-header" style={{ marginBottom: '16px' }}>
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-[12px] bg-[#496B50] text-white flex items-center justify-center font-semibold text-sm shrink-0 border border-[#B6C9B2]/25">
              {agent.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <h2 className="loan-card-title" style={{ fontSize: '22px' }}>{agent.name}</h2>
              <p className="loan-card-meta loan-card-nums">Agent ID: {agent.id}</p>
            </div>
          </div>
        </div>

        <div className="loan-card-stats">
          <div className="loan-card-stat">
            <p className="loan-card-stat-label">Assigned Centres</p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-semibold text-white tabular-nums leading-none">
                {agent.assignedSectors.length}
              </span>
              <span className="text-xs text-[#B6C9B2]">
                {agent.assignedSectors.length === 1 ? 'centre' : 'centres'}
              </span>
            </div>
            {agent.assignedSectors.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {(showAllCentres ? agent.assignedSectors : agent.assignedSectors.slice(0, 4)).map(secId => {
                  const sec = state.sectors.find(s => s.id === secId);
                  const code = secId.replace(/^SEC-/, '');
                  return (
                    <span
                      key={secId}
                      title={sec ? `${secId}: ${sec.name}` : secId}
                      className="px-2 py-0.5 rounded-[6px] bg-white/10 text-white text-xs font-medium tabular-nums"
                    >
                      {code}
                    </span>
                  );
                })}
                {agent.assignedSectors.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCentres(prev => !prev)}
                    className="px-2 py-0.5 rounded-[6px] border border-white/25 text-[#B6C9B2] hover:text-white hover:border-white/50 text-xs font-medium tabular-nums transition-colors cursor-pointer"
                  >
                    {showAllCentres ? 'Less' : `+${agent.assignedSectors.length - 4}`}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="loan-card-stat">
            <p className="loan-card-stat-label">Collected Today</p>
            <p className="loan-card-stat-value loan-card-nums">₹{Number(agent.collectionsToday).toLocaleString('en-IN')}</p>
          </div>
          <div className="loan-card-stat loan-card-stat--focus">
            <p className="loan-card-stat-label">Lifetime Collections</p>
            <p className="loan-card-stat-value loan-card-nums">₹{Number(agent.totalCollections).toLocaleString('en-IN')}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-2 mb-6 border-b border-[#B6C9B2] pb-4">
        {sectionTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAgentTab(tab.id)}
            className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-[8px] text-xs sm:text-sm font-semibold transition-all flex items-center justify-center text-center gap-2 cursor-pointer ${
              agentTab === tab.id ? activeTabCls : inactiveTabCls
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
        {agentSection === 'loans' && (
          <button
            type="button"
            onClick={openAddSectorModal}
            className="col-span-2 sm:col-span-1 min-h-[40px] px-4 py-2 rounded-[8px] text-xs sm:text-sm font-semibold bg-[#202C24] text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>+ Add Centre</span>
          </button>
        )}
      </div>

      <div id="agentTabContent">
        {agentTab === 'collections' && (
          <AgentCollectionsTab
            state={state}
            agent={agent}
            selectedSectorId={selectedSectorId}
            setSelectedSectorId={setSelectedSectorId}
            onOpenCollectModal={openCollectModal}
            onOpenNonPaymentModal={openNonPaymentModal}
            onOpenReceiptModal={openReceiptModal}
          />
        )}
        {agentTab === 'overdue' && (
          <AgentOverdueTab
            state={state}
            agent={agent}
            onOpenCollectModal={openCollectModal}
          />
        )}
        {agentTab === 'disbursements' && (
          <AgentDisbursementsTab
            state={state}
            agent={agent}
            onConfirmDisbursement={handleConfirmDisbursement}
          />
        )}
        {agentTab === 'new_loan' && (
          <AgentNewLoanTab
            state={state}
            agent={agent}
            wizName={wizName}
            setWizName={setWizName}
            wizMobile={wizMobile}
            setWizMobile={setWizMobile}
            wizVerificationStatus={wizVerificationStatus}
            setWizVerificationStatus={setWizVerificationStatus}
            wizSector={wizSector}
            setWizSector={setWizSector}
            wizAddress={wizAddress}
            setWizAddress={setWizAddress}
            wizOccupation={wizOccupation}
            setWizOccupation={setWizOccupation}
            wizCycle={wizCycle}
            setWizCycle={setWizCycle}
            wizInitialAmount={wizInitialAmount}
            setWizInitialAmount={setWizInitialAmount}
            wizVisitDate={wizVisitDate}
            setWizVisitDate={setWizVisitDate}
            wizNotes={wizNotes}
            setWizNotes={setWizNotes}
            wizCheckedMap={wizCheckedMap}
            setWizCheckedMap={setWizCheckedMap}
            wizAnswersMap={wizAnswersMap}
            setWizAnswersMap={setWizAnswersMap}
            wizCertify={wizCertify}
            setWizCertify={setWizCertify}
            onSubmit={handleNewLoanSubmit}
          />
        )}
        {agentTab === 'active_clients' && <AgentActiveClientsTab store={store} />}
        {agentTab === 'day_by_day_report' && <AgentDayByDayReportTab state={state} agent={agent} />}
        {agentTab === 'pending_report' && <AgentPendingReportTab state={state} agent={agent} />}
        {agentTab === 'referral_report' && (
          <AgentReferralReportTab
            store={store}
            agent={agent}
            referralFilters={referralFilters}
            setReferralFilters={setReferralFilters}
            onOpenRespondQueryModal={openRespondQueryModal}
          />
        )}
        {agentTab === 'cash_recon' && <AgentCashReconTab store={store} agent={agent} />}
        {agentTab === 'expenses' && (
          <AgentExpensesTab state={state} store={store} agent={agent} showToast={showToast} />
        )}
      </div>

      <AgentModals
        state={state}
        collectTarget={collectTarget}
        collectAmount={collectAmount}
        setCollectAmount={setCollectAmount}
        collectMaxAmount={collectMaxAmount}
        collectLoan={collectLoan}
        collectClient={collectClient}
        setCollectTarget={setCollectTarget}
        paymentMode={paymentMode}
        setPaymentMode={setPaymentMode}
        denoms={denoms}
        setDenoms={setDenoms}
        denomTotal={denomTotal}
        upiTxnId={upiTxnId}
        setUpiTxnId={setUpiTxnId}
        agentAck={agentAck}
        setAgentAck={setAgentAck}
        handleCollectionSubmit={handleCollectionSubmit}
        npTarget={npTarget}
        npLoan={npLoan}
        npClient={npClient}
        setNpTarget={setNpTarget}
        npReason={npReason}
        setNpReason={setNpReason}
        npFollowUp={npFollowUp}
        setNpFollowUp={setNpFollowUp}
        npRemarks={npRemarks}
        setNpRemarks={setNpRemarks}
        handleNonPaymentSubmit={handleNonPaymentSubmit}
        respondQuery={respondQuery}
        setRespondQueryId={setRespondQueryId}
        agRespText={agRespText}
        setAgRespText={setAgRespText}
        agRespPlan={agRespPlan}
        setAgRespPlan={setAgRespPlan}
        handleRespondQuerySubmit={handleRespondQuerySubmit}
        showAddSectorModal={showAddSectorModal}
        setShowAddSectorModal={setShowAddSectorModal}
        newSecName={newSecName}
        setNewSecName={setNewSecName}
        newSecLocality={newSecLocality}
        setNewSecLocality={setNewSecLocality}
        newSecAgent={newSecAgent}
        setNewSecAgent={setNewSecAgent}
        handleNewSectorSubmit={handleNewSectorSubmit}
      />
    </div>
  );
}
