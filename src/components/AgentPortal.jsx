import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';

const QUESTIONNAIRE_SECTIONS = [
  {
    title: '1. CUSTOMER IDENTIFICATION',
    questions: [
      { id: '1_1', text: '1.1 What is your full name?' },
      { id: '1_2', text: '1.2 What is your date of birth / age?' },
      { id: '1_3', text: '1.3 What is your current residential address?' },
      { id: '1_4', text: '1.4 How long have you been residing at this address?' },
      { id: '1_5', text: '1.5 Who are the members of your family?' }
    ]
  },
  {
    title: '2. LOAN REQUIREMENT AND PURPOSE',
    questions: [
      { id: '2_1', text: '2.1 Why do you want to obtain a loan?' },
      { id: '2_2', text: '2.2 How much loan amount do you require?' },
      { id: '2_3', text: '2.3 For what purpose are you going to use this loan amount?' },
      { id: '2_4', text: '2.4 Have you already obtained any loans from other banks / NBFCs / financial institutions?' }
    ]
  },
  {
    title: '3. INCOME / OCCUPATION',
    questions: [
      { id: '3_1', text: '3.1 What is your occupation / business?' },
      { id: '3_2', text: '3.2 How long have you been engaged in this occupation / business?' },
      { id: '3_3', text: '3.3 What is your approximate monthly income?' },
      { id: '3_4', text: '3.4 What are your major monthly expenses?' },
      { id: '3_5', text: '3.5 Is your income regular or seasonal?' }
    ]
  },
  {
    title: '4. EXISTING LOANS AND REPAYMENT',
    questions: [
      { id: '4_1', text: '4.1 Do you currently have any other loans?' },
      { id: '4_2', text: '4.2 What is your monthly EMI / loan repayment amount?' },
      { id: '4_3', text: '4.3 Are all your loan instalments being paid regularly?' },
      { id: '4_4', text: '4.4 Have you faced any difficulties in repaying loans in the past?' }
    ]
  },
  {
    title: '5. FAMILY AND GUARANTORS',
    questions: [
      { id: '5_1', text: '5.1 Who supports your family expenses?' },
      { id: '5_2', text: '5.2 Does your family know about this loan?' },
      { id: '5_3', text: '5.3 Can you provide the contact numbers of the required guarantors?' },
      { id: '5_4', text: '5.4 Are the guarantors well known to you?' }
    ]
  },
  {
    title: '6. FINAL CONFIRMATION',
    questions: [
      { id: '6_1', text: '6.1 Have you understood the loan amount, repayment amount, repayment period, and applicable charges?' },
      { id: '6_2', text: '6.2 Has anyone told you that you must pay additional money to obtain this loan?' },
      { id: '6_3', text: '6.3 Are all the details and documents you have provided accurate?' },
      { id: '6_4', text: '6.4 Is there any other information about your financial situation that you would like to share with us?' }
    ]
  }
];

function formatShortDate(dateStr) {
  if (!dateStr || dateStr === '-') return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym || '-';
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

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
    state,
    store,
    agentSection,
    agentTab,
    setAgentTab,
    openReceiptModal
  } = useApp();

  const [currentAgentId] = useState('AGT-01');
  const [selectedSectorId, setSelectedSectorId] = useState('ALL');
  const [referralFilters, setReferralFilters] = useState({ status: 'All', centre: 'All' });

  const [collectTarget, setCollectTarget] = useState(null);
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
  const [wizVisitDate, setWizVisitDate] = useState(new Date().toISOString().substring(0, 10));
  const [wizNotes, setWizNotes] = useState('Conducted physical residence inspection. Household livelihood verified with genuine daily cash flow. Recommended for approval.');
  const [wizCheckedMap, setWizCheckedMap] = useState({});
  const [wizAnswersMap, setWizAnswersMap] = useState({});
  const [wizCertify, setWizCertify] = useState(true);

  const agent = state.agents.find(a => a.id === currentAgentId) || state.agents[0];

  const openCollectModal = (loanId, weekNumber) => {
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan) return alert('Loan not found');
    setCollectTarget({ loanId, weekNumber });
    setPaymentMode('Cash');
    setDenoms(getInitialDenoms(loan.weeklyEmi));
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
        agentId: currentAgentId
      });
      setCollectTarget(null);
      openReceiptModal(receipt.receiptNumber);
    } catch (err) {
      alert('Error: ' + err.message);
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
        agentId: currentAgentId
      });
      setNpTarget(null);
      alert(`Non-payment acknowledged. Follow-up scheduled for ${npFollowUp}.`);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleNewSectorSubmit = (e) => {
    e.preventDefault();
    try {
      store.addSector({ name: newSecName, locality: newSecLocality, defaultAgentId: newSecAgent });
      setShowAddSectorModal(false);
      alert(`Centre "${newSecName}" added successfully!`);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleRespondQuerySubmit = (e) => {
    e.preventDefault();
    if (!respondQueryId) return;
    store.updateAgentQuery({
      queryId: respondQueryId,
      agentResponse: agRespText,
      actionPlan: agRespPlan
    });
    setRespondQueryId(null);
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
          householdMonthlyIncome: 18000,
          residenceYears: 5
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
          riskRating: 'Low Risk (Grade A)'
        },
        kyc: {
          documentStatus: wizVerificationStatus,
          verifiedAt: new Date().toISOString()
        },
        visit: {
          visitDate: wizVisitDate,
          physicalLocationChecked: true,
          businessPremisesChecked: true,
          photographsAttached: ['site_visit_verified.jpg'],
          agentRecommendation: wizNotes,
          agentSignature: `Verified by ${currentAgentId}`
        },
        agentId: currentAgentId
      });

      alert(`Loan Application ${newReq.id} for ${wizName} successfully submitted to Administrator!`);
      setWizName('');
      setWizMobile('9842');
      setWizAddress('');
      setWizOccupation('');
      setWizCheckedMap({});
      setWizAnswersMap({});
      setAgentTab('collections');
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const activeTabCls = 'bg-[#496B50] text-white border border-[#496B50]';
  const inactiveTabCls = 'bg-white text-[#202C24] border border-[#B6C9B2]';
  const sectionTabs =
    agentSection === 'loans'
      ? [
          { id: 'collections', label: "Today's Collections & Centres" },
          { id: 'new_loan', label: 'New Loan Request' }
        ]
      : [
          { id: 'active_clients', label: 'Active Clients Report' },
          { id: 'referral_report', label: 'My Referral Report' },
          { id: 'cash_recon', label: 'Daily Cash Reconciliation' }
        ];

  const renderCollectionsTab = () => {
    const assignedSectorObjects = state.sectors.filter(s => agent.assignedSectors.includes(s.id));
    const eligibleLoans = state.loans.filter(l => {
      if (l.status !== 'Active') return false;
      if (selectedSectorId !== 'ALL' && l.sectorId !== selectedSectorId) return false;
      return agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id;
    });

    const allAgentLoansCount = state.loans.filter(
      l => l.status === 'Active' && (agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)
    ).length;

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#202C24]">Today&apos;s Collections &amp; Centres</h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-xs text-[#496B50] font-semibold mr-1">Centre:</span>
          <button
            type="button"
            onClick={() => setSelectedSectorId('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedSectorId === 'ALL' ? 'bg-[#496B50] text-white' : 'bg-[#E8EFE5] text-[#202C24]'
            }`}
          >
            All Centres ({allAgentLoansCount})
          </button>
          {assignedSectorObjects.map(s => {
            const count = state.loans.filter(l => l.status === 'Active' && l.sectorId === s.id).length;
            const isSelected = selectedSectorId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSectorId(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected ? 'bg-[#496B50] text-white' : 'bg-[#E8EFE5] text-[#202C24]'
                }`}
              >
                {s.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {eligibleLoans.length > 0 ? (
            eligibleLoans.map(loan => {
              const client = state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: '9876543210' };
              const sector = state.sectors.find(s => s.id === loan.sectorId) || { name: 'Rameswaram' };
              const currentInstalment =
                loan.schedule.find(s => s.status === 'Due Today' || s.week === loan.totalPaidWeeks + 1) ||
                loan.schedule[loan.totalPaidWeeks] ||
                loan.schedule[0];
              const isPaid = currentInstalment && currentInstalment.status === 'Paid';
              const isMissed = currentInstalment && currentInstalment.status === 'Missed';

              return (
                <div key={loan.id} className="bg-white rounded-[12px] p-5 border border-[#B6C9B2] transition-all flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#496B50] mb-2.5">
                      {loan.cycleName.replace(' (Micro-Support)', '')}
                    </p>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#E8EFE5] text-[#496B50] flex items-center justify-center font-bold text-sm shrink-0">
                        {client.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#202C24]">{client.name}</h3>
                        <p className="text-xs text-[#496B50] mt-0.5">
                          <a href={`tel:${client.mobile}`} className="text-[#496B50] hover:underline">{client.mobile}</a>
                        </p>
                        <p className="text-xs text-[#496B50] mt-0.5">{sector.name}</p>
                      </div>
                    </div>

                    <div className="mt-4 p-3.5 bg-[#E8EFE5]/70 rounded-xl border border-[#E8EFE5] text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[#496B50] font-medium">
                          Weekly EMI{' '}
                          <span className="tabular-nums text-[#202C24] font-semibold">
                            (W{currentInstalment ? currentInstalment.week : 1}/{loan.tenureWeeks})
                          </span>
                          :
                        </span>
                        <span className="text-base font-semibold text-[#202C24] tabular-nums">₹{loan.weeklyEmi}</span>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-[#496B50]">
                        <span>Principal Repaid: ₹{loan.principalPerWeek}</span>
                        <span>Interest Paid: ₹{loan.interestPerWeek}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#E8EFE5] flex items-center gap-2">
                    {isPaid ? (
                      <div className="w-full flex items-center justify-between">
                        <span className="px-3 py-1.5 bg-[#E8EFE5] text-[#496B50] text-xs font-bold rounded-xl flex items-center gap-1.5">
                          ✓ Collected Today (W{currentInstalment.week})
                        </span>
                        <button
                          type="button"
                          onClick={() => openReceiptModal(currentInstalment.receiptNo)}
                          className="px-3 py-1.5 bg-[#E8EFE5] text-[#202C24] text-xs font-semibold rounded-xl border border-[#B6C9B2] cursor-pointer"
                        >
                          View Slip
                        </button>
                      </div>
                    ) : isMissed ? (
                      <div className="w-full flex items-center justify-between">
                        <span className="px-3 py-1.5 bg-[#F28B7A]/15 text-[#B93822] text-xs font-bold rounded-xl flex items-center gap-1.5">
                          ✕ Missed Payment
                        </span>
                        <button
                          type="button"
                          onClick={() => openCollectModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                          className="px-3 py-1.5 bg-[#496B50] text-white text-xs font-semibold rounded-xl cursor-pointer"
                        >
                          Retry Collect
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openCollectModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                          className="flex-1 py-2.5 bg-[#496B50] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Collect ₹{loan.weeklyEmi}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openNonPaymentModal(loan.id, currentInstalment ? currentInstalment.week : 1)}
                          className="px-3 py-2.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] text-xs font-semibold rounded-xl transition-all cursor-pointer"
                        >
                          Did Not Pay
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full bg-white p-8 rounded-[12px] text-center border border-[#B6C9B2] text-[#496B50] text-xs">
              No active collection tasks found for the selected centre filter.
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderNewLoanTab = () => (
    <div className="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2]">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-[#202C24]">New Loan Request</h3>
        </div>

        <form onSubmit={handleNewLoanSubmit} className="space-y-6 text-xs">
          <div className="p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
            <h4 className="text-sm font-bold text-[#202C24] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center">1</span>
              Step 1: Primary Field Checklist
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Applicant Full Name: *</label>
                <input
                  type="text"
                  required
                  value={wizName}
                  onChange={e => setWizName(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Mobile Number: *</label>
                <input
                  type="tel"
                  required
                  value={wizMobile}
                  onChange={e => setWizMobile(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Offline Verification Status *</label>
                <select
                  required
                  value={wizVerificationStatus}
                  onChange={e => setWizVerificationStatus(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                >
                  <option value="Verified (Offline)">Verified (Offline)</option>
                  <option value="Pending Offline Verification">Pending Offline Verification</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Assigned Centre: *</label>
                <select
                  required
                  value={wizSector}
                  onChange={e => setWizSector(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                >
                  {state.sectors.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#202C24] mb-1">Residential Address: *</label>
                <input
                  type="text"
                  required
                  value={wizAddress}
                  onChange={e => setWizAddress(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Primary Occupation / Trade: *</label>
                <input
                  type="text"
                  required
                  value={wizOccupation}
                  onChange={e => setWizOccupation(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Loan Cycle Selection: *</label>
                <select
                  required
                  value={wizCycle}
                  onChange={e => setWizCycle(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                >
                  {state.loanCycles.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} - ₹{c.principal} ({c.tenureWeeks} wks @ ₹{c.weeklyEmi}/wk)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[#B6C9B2] space-y-4">
              <div className="text-center pb-2 border-b border-[#B6C9B2]">
                <h5 className="text-sm font-bold text-[#202C24] uppercase tracking-wide">
                  Customer Loan Verification Questionnaire
                </h5>
              </div>

              <div className="space-y-4">
                {QUESTIONNAIRE_SECTIONS.map(sec => (
                  <div key={sec.title} className="bg-white rounded-xl border border-[#B6C9B2] overflow-hidden">
                    <div className="bg-[#E8EFE5] px-3 py-2 text-xs font-bold text-[#202C24] border-b border-[#B6C9B2]">
                      {sec.title}
                    </div>
                    <div className="divide-y divide-[#E8EFE5] text-xs">
                      {sec.questions.map(q => (
                        <div key={q.id} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label htmlFor={`chk_q_${q.id}`} className="flex items-start gap-2 text-[#202C24] cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              id={`chk_q_${q.id}`}
                              checked={Boolean(wizCheckedMap[q.id])}
                              onChange={e => setWizCheckedMap(prev => ({ ...prev, [q.id]: e.target.checked }))}
                              className="mt-0.5 text-[#496B50] rounded border-[#B6C9B2] shrink-0"
                            />
                            <span>{q.text}</span>
                          </label>
                          <input
                            type="text"
                            value={wizAnswersMap[q.id] || ''}
                            onChange={e => setWizAnswersMap(prev => ({ ...prev, [q.id]: e.target.value }))}
                            className="sm:w-56 bg-[#E8EFE5]/50 border border-[#B6C9B2] rounded-lg px-2.5 py-1 text-[11px] text-[#202C24] placeholder:text-[#496B50]/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#496B50]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
            <h4 className="text-sm font-bold text-[#202C24] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center">2</span>
              In-Person Physical Visit Verification
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Field Visit Date *</label>
                <input
                  type="date"
                  required
                  value={wizVisitDate}
                  onChange={e => setWizVisitDate(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold text-[#202C24] mb-1">Derived Credit Eligibility Score</label>
                <input
                  type="text"
                  readOnly
                  value="790 / 900 (Low Risk - Grade A)"
                  className="w-full bg-[#E8EFE5] border border-[#B6C9B2] rounded-xl p-2.5 font-bold text-[#496B50]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#202C24] mb-1">Agent Field Assessment &amp; Recommendation: *</label>
                <textarea
                  rows={2}
                  required
                  value={wizNotes}
                  onChange={e => setWizNotes(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
            </div>

            <div className="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  required
                  checked={wizCertify}
                  onChange={e => setWizCertify(e.target.checked)}
                  className="text-[#496B50] rounded"
                />
                <span className="text-[11px] text-[#202C24] font-semibold">
                  I, {agent.name}, certify that I personally visited the borrower&apos;s home in Rameswaram and verified all details.
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <button type="submit" className="px-6 py-3 bg-[#202C24] text-white rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer">
              <span>Submit Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderReferralReportTab = () => {
    const rep = store.getAgentReferralReport(agent.id);
    if (!rep) return null;

    const { assignedCentreNames, kpis, borrowerRows, ageingBuckets, monthlyTrend, isAutoFlagged, flagReasons, fairness, queryLog } = rep;
    const filteredRows = borrowerRows.filter(r => {
      if (referralFilters.status !== 'All' && r.status !== referralFilters.status) return false;
      if (referralFilters.centre !== 'All' && r.sectorName !== referralFilters.centre) return false;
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
          <h3 className="text-base font-semibold text-[#202C24]">Referral Performance &amp; Accountability Report</h3>
          <button type="button" onClick={() => window.print()} className="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] cursor-pointer">
            Print Report
          </button>
        </div>

        <div className="rounded-[20px] border border-[#B6C9B2] overflow-hidden bg-white">
          <div className="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h4 className="text-xl font-semibold text-white">{agent.name}</h4>
                <span className="text-xs text-[#B6C9B2] tabular-nums">{agent.id}</span>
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
                value={referralFilters.status}
                onChange={e => setReferralFilters(prev => ({ ...prev, status: e.target.value }))}
                className="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]"
              >
                {['All', 'On track', 'Late'].map(st => (
                  <option key={st} value={st}>Status: {st}</option>
                ))}
              </select>
              <select
                value={referralFilters.centre}
                onChange={e => setReferralFilters(prev => ({ ...prev, centre: e.target.value }))}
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
                  <th className="py-3 pl-3 pr-6 text-left">Last Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#496B50]">No referred borrowers match the selected filters.</td>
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
                      </td>
                      <td className="py-3.5 pl-3 pr-6 max-w-xs">
                        <div className="tabular-nums font-medium text-[#202C24]">{formatShortDate(r.lastFollowUpDate)}</div>
                        <div className="text-[11px] text-[#496B50] truncate">{r.lastFollowUpNote}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5]">
            <h4 className="text-sm font-semibold text-[#202C24]">Agent Query Log</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Date</th>
                  <th className="py-3 px-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">Issue</th>
                  <th className="py-3 px-3 text-left">My Response</th>
                  <th className="py-3 px-3 text-left">Admin Remark</th>
                  <th className="py-3 px-3 text-left">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {queryLog.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#496B50]">No queries raised against your account.</td>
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
                        {q.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => openRespondQueryModal(q.id)}
                            className="px-2.5 py-1 bg-[#202C24] text-white rounded-[8px] text-[11px] font-medium cursor-pointer"
                          >
                            Respond
                          </button>
                        )}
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

  const renderActiveClientsTab = () => {
    const activeClients = store.getActiveClientsReport().filter(item => Boolean(item.activeLoan));

    return (
      <div className="bg-white rounded-[12px] p-5 md:p-6 border border-[#B6C9B2]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold text-[#202C24]">Active Clients Report</h3>
          </div>
          <div className="text-xs text-[#496B50] tabular-nums">
            <strong className="text-[#202C24] font-semibold">{activeClients.length}</strong> active
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="bg-[#E8EFE5] text-[#202C24] uppercase text-[11px] tracking-wider">
                <th scope="col" className="py-2.5 px-3 font-semibold rounded-l-[12px]">Client</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Centre</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Occupation</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Active Loan</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Weekly EMI</th>
                <th scope="col" className="py-2.5 px-3 font-semibold">Paid / Tenure</th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Outstanding</th>
                <th scope="col" className="py-2.5 px-3 font-semibold rounded-r-[12px]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5] font-medium">
              {activeClients.map(item => {
                const c = item.client;
                const l = item.activeLoan;
                return (
                  <tr key={c.id} className="hover:bg-[#E8EFE5]/45 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#202C24]">{c.name}</div>
                      <div className="text-[11px] text-[#496B50]">{c.mobile}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[#496B50]">{item.sectorName}</td>
                    <td className="py-2.5 px-3 text-[#496B50]">{c.occupation}</td>
                    <td className="py-2.5 px-3">
                      {l ? (
                        <>
                          <div className="font-semibold text-[#202C24]">{l.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                          <div className="text-[11px] text-[#496B50] whitespace-nowrap">
                            Principal: ₹{Number(l.principal).toLocaleString('en-IN')}
                          </div>
                        </>
                      ) : (
                        <span className="text-[#496B50]">No active loan</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#202C24] whitespace-nowrap">
                      {l ? `₹${Number(l.weeklyEmi).toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-[#496B50] whitespace-nowrap">
                      {l ? `${l.totalPaidWeeks} of ${l.tenureWeeks} wks` : '-'}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-semibold whitespace-nowrap ${l ? 'text-[#202C24]' : 'text-[#496B50]'}`}>
                      {l ? `₹${Number(l.totalOutstanding).toLocaleString('en-IN')}` : '₹0'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-[8px] text-[11px] font-semibold border ${
                          l ? 'bg-[#E8EFE5] text-[#202C24] border-[#B6C9B2]' : 'bg-white text-[#496B50] border-[#B6C9B2]'
                        }`}
                      >
                        {l ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderCashReconTab = () => {
    const recon = store.getDailyCashReconciliation(agent.id);

    return (
      <div className="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2] max-w-2xl mx-auto">
        <div className="flex items-center justify-between pb-4 border-b border-[#B6C9B2] mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#202C24]">Daily Cash Denomination &amp; Reconciliation</h3>
            <p className="text-xs text-[#496B50]">{agent.name}</p>
          </div>
        </div>

        <div className="space-y-6 text-xs">
          <div className="p-4 bg-[#202C24] text-white rounded-[12px] flex justify-between items-center">
            <div>
              <p className="text-[#B6C9B2] text-xs">Total Physical Cash Collected:</p>
              <p className="text-3xl font-semibold tabular-nums mt-0.5 text-[#B6C9B2]">
                ₹{recon.totalCashAmount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[#496B50]">Receipt:</span>
              <p className="text-xl font-bold tabular-nums">{recon.receiptCount} Slips</p>
            </div>
          </div>

          <div className="bg-[#E8EFE5] p-4 rounded-[12px] border border-[#B6C9B2]">
            <h4 className="font-bold text-[#202C24] mb-3">Denomination Summary:</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(recon.denominationSummary).map(([denom, count]) => {
                const subtotal = (denom === 'coins' ? 1 : Number(denom)) * count;
                return (
                  <div key={denom} className="bg-white p-2.5 rounded-xl border border-[#B6C9B2] flex justify-between items-center">
                    <span className="text-[#496B50] font-bold">₹{denom}:</span>
                    <span className="tabular-nums font-bold text-[#202C24]">{count} ({subtotal})</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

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
            <p className="loan-card-stat-value loan-card-nums">{agent.assignedSectors.join(', ') || 'All'}</p>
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

      <div className="flex flex-wrap items-center justify-center gap-2 mb-6 border-b border-[#B6C9B2] pb-4">
        {sectionTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAgentTab(tab.id)}
            className={`px-4 py-2 rounded-[8px] text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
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
            className="px-4 py-2 rounded-[8px] text-xs font-semibold bg-[#202C24] text-white flex items-center gap-2 cursor-pointer"
          >
            <span>+ Add Centre</span>
          </button>
        )}
      </div>

      <div id="agentTabContent">
        {agentTab === 'collections' && renderCollectionsTab()}
        {agentTab === 'new_loan' && renderNewLoanTab()}
        {agentTab === 'active_clients' && renderActiveClientsTab()}
        {agentTab === 'referral_report' && renderReferralReportTab()}
        {agentTab === 'cash_recon' && renderCashReconTab()}
      </div>

      {collectLoan && (
        <div
          id="collectModalBackdrop"
          onClick={e => { if (e.target === e.currentTarget) setCollectTarget(null); }}
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full border border-[#B6C9B2] overflow-hidden my-6">
            <div className="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Record Weekly EMI Collection</h3>
                <p className="text-xs text-[#B6C9B2]">{collectClient?.name} | Loan {collectLoan.id} (Week {collectTarget.weekNumber})</p>
              </div>
              <button type="button" onClick={() => setCollectTarget(null)} className="text-[#496B50] text-lg cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCollectionSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] flex justify-between items-center">
                <div>
                  <p className="text-[#496B50] font-semibold">Weekly EMI:</p>
                  <p className="text-xs text-[#496B50]">
                    Principal: ₹{collectLoan.principalPerWeek} | Interest: ₹{collectLoan.interestPerWeek}
                  </p>
                </div>
                <p className="text-2xl font-semibold text-[#202C24] tabular-nums">₹{collectLoan.weeklyEmi}</p>
              </div>

              <div>
                <label className="block font-bold text-[#202C24] mb-1.5">Payment Mode:</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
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
                  <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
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
                      className={`px-2 py-0.5 rounded tabular-nums font-bold text-xs ${
                        denomTotal === collectLoan.weeklyEmi ? 'bg-[#E8EFE5] text-[#496B50]' : 'bg-[#B6C9B2]/50 text-[#496B50]'
                      }`}
                    >
                      Total: ₹{denomTotal}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                    {[500, 200, 100, 50, 20, 10, 'coins'].map(d => (
                      <div key={d}>
                        <label className="block text-[10px] font-bold text-[#496B50] uppercase mb-0.5">₹{d}</label>
                        <input
                          type="number"
                          min="0"
                          value={denoms[d] ?? 0}
                          onChange={e => setDenoms(prev => ({ ...prev, [d]: Number(e.target.value || 0) }))}
                          className="w-full bg-white border border-[#B6C9B2] rounded-lg p-1.5 text-center font-bold text-[#202C24] text-xs focus:ring-1 focus:ring-[#496B50]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-2">
                  <label className="block font-bold text-[#202C24]">UPI Transaction Reference ID (UTR / RRN):</label>
                  <input
                    type="text"
                    value={upiTxnId}
                    onChange={e => setUpiTxnId(e.target.value)}
                    className="w-full bg-white border border-[#B6C9B2] rounded-lg p-2 tabular-nums text-[#202C24] text-xs"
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
                  <span className="text-[11px] text-[#202C24] font-medium">
                    <strong>
                      I hereby confirm that I have physically met the borrower and collected the weekly EMI instalment in full compliance with field operational guidelines.
                    </strong>
                  </span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCollectTarget(null)}
                  className="px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 bg-[#496B50] text-white rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer">
                  <span>✓ Confirm &amp; Issue Official Receipt</span>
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn"
        >
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#B6C9B2] overflow-hidden my-6">
            <div className="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Record Client Non-Payment</h3>
              <button type="button" onClick={() => setNpTarget(null)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleNonPaymentSubmit} className="p-6 space-y-4 text-xs">
              <p className="text-[#496B50]">
                Client: <strong className="text-[#202C24]">{npClient?.name}</strong> (Week {npTarget.weekNumber} - ₹{npLoan.weeklyEmi})
              </p>

              <div>
                <label className="block font-bold text-[#202C24] mb-1">Primary Reason for Non-Payment:</label>
                <select
                  required
                  value={npReason}
                  onChange={e => setNpReason(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]"
                >
                  <option value="Family emergency / unexpected expense">Family emergency / unexpected expense</option>
                  <option value="Business revenue / cash collection delayed">Business revenue / cash collection delayed</option>
                  <option value="Client out of town / island temporary transit">Client out of town / island temporary transit</option>
                  <option value="Medical expense / illness in household">Medical expense / illness in household</option>
                  <option value="Other personal financial constraint">Other personal financial constraint</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#202C24] mb-1">Next Follow-up Visit Date:</label>
                <input
                  type="date"
                  required
                  value={npFollowUp}
                  onChange={e => setNpFollowUp(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#202C24] mb-1">Field Collection Notes:</label>
                <textarea
                  rows={2}
                  value={npRemarks}
                  onChange={e => setNpRemarks(e.target.value)}
                  className="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setNpTarget(null)} className="px-4 py-2 border rounded-xl text-[#496B50] font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 bg-[#B93822] text-white rounded-xl font-bold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
              <h3 className="text-sm font-semibold text-[#202C24]">Respond to Query · {respondQuery.borrowerName}</h3>
              <button type="button" onClick={() => setRespondQueryId(null)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleRespondQuerySubmit} className="space-y-3">
              <div>
                <label className="block font-medium text-[#202C24] mb-1">Written Response *</label>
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
                <label className="block font-medium text-[#202C24] mb-1">Action Plan *</label>
                <input
                  type="text"
                  required
                  value={agRespPlan}
                  onChange={e => setAgRespPlan(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2"
                  placeholder="e.g. Home visit & promise-to-pay date"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRespondQueryId(null)} className="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold cursor-pointer">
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
          className="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
              <h3 className="text-base font-bold text-[#202C24]">+ Add Centre</h3>
              <button type="button" onClick={() => setShowAddSectorModal(false)} className="text-[#496B50] cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleNewSectorSubmit} className="space-y-3">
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
                <button type="button" onClick={() => setShowAddSectorModal(false)} className="px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50] cursor-pointer">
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
