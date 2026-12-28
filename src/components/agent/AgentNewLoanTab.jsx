import React from 'react';

export const QUESTIONNAIRE_SECTIONS = [
  {
    title: '1. CUSTOMER IDENTIFICATION',
    questions: [
      { id: '1_1', text: '1.1 What is your full name?' },
      { id: '1_2', text: '1.2 What is your date of birth / age?' },
      { id: '1_3', text: '1.3 What is your current residential address?' },
      { id: '1_4', text: '1.4 How long have you been residing at this address?' },
      { id: '1_5', text: '1.5 Who are the members of your family?' },
    ],
  },
  {
    title: '2. LOAN REQUIREMENT AND PURPOSE',
    questions: [
      { id: '2_1', text: '2.1 Why do you want to obtain a loan?' },
      { id: '2_2', text: '2.2 How much loan amount do you require?' },
      { id: '2_3', text: '2.3 For what purpose are you going to use this loan amount?' },
      { id: '2_4', text: '2.4 Have you already obtained any loans from other banks / NBFCs / financial institutions?' },
    ],
  },
  {
    title: '3. INCOME / OCCUPATION',
    questions: [
      { id: '3_1', text: '3.1 What is your occupation / business?' },
      { id: '3_2', text: '3.2 How long have you been engaged in this occupation / business?' },
      { id: '3_3', text: '3.3 What is your approximate monthly income?' },
      { id: '3_4', text: '3.4 What are your major monthly expenses?' },
      { id: '3_5', text: '3.5 Is your income regular or seasonal?' },
    ],
  },
  {
    title: '4. EXISTING LOANS AND REPAYMENT',
    questions: [
      { id: '4_1', text: '4.1 Do you currently have any other loans?' },
      { id: '4_2', text: '4.2 What is your monthly EMI / loan repayment amount?' },
      { id: '4_3', text: '4.3 Are all your loan instalments being paid regularly?' },
      { id: '4_4', text: '4.4 Have you faced any difficulties in repaying loans in the past?' },
    ],
  },
  {
    title: '5. FAMILY AND GUARANTORS',
    questions: [
      { id: '5_1', text: '5.1 Who supports your family expenses?' },
      { id: '5_2', text: '5.2 Does your family know about this loan?' },
      { id: '5_3', text: '5.3 Can you provide the contact numbers of the required guarantors?' },
      { id: '5_4', text: '5.4 Are the guarantors well known to you?' },
    ],
  },
  {
    title: '6. FINAL CONFIRMATION',
    questions: [
      { id: '6_1', text: '6.1 Have you understood the loan amount, repayment amount, repayment period, and applicable charges?' },
      { id: '6_2', text: '6.2 Has anyone told you that you must pay additional money to obtain this loan?' },
      { id: '6_3', text: '6.3 Are all the details and documents you have provided accurate?' },
      { id: '6_4', text: '6.4 Is there any other information about your financial situation that you would like to share with us?' },
    ],
  },
];

export default function AgentNewLoanTab({
  state,
  agent,
  wizName,
  setWizName,
  wizMobile,
  setWizMobile,
  wizVerificationStatus,
  setWizVerificationStatus,
  wizSector,
  setWizSector,
  wizAddress,
  setWizAddress,
  wizOccupation,
  setWizOccupation,
  wizCycle,
  setWizCycle,
  wizInitialAmount,
  setWizInitialAmount,
  wizVisitDate,
  setWizVisitDate,
  wizNotes,
  setWizNotes,
  wizCheckedMap,
  setWizCheckedMap,
  wizAnswersMap,
  setWizAnswersMap,
  wizCertify,
  setWizCertify,
  onSubmit,
}) {
  return (
    <div className="bg-white rounded-[12px] p-4 sm:p-6 md:p-8 border border-[#B6C9B2]">
      <div className="max-w-3xl mx-auto">
        <div className="mb-5 sm:mb-6">
          <h3 className="text-lg sm:text-xl font-semibold text-[#202C24]">New Loan Request</h3>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 sm:space-y-6 text-sm">
          <div className="p-3.5 sm:p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
            <h4 className="text-base font-bold text-[#202C24] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center shrink-0">1</span>
              Step 1: Primary Field Checklist
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Applicant Full Name</label>
                <input
                  type="text"
                  required
                  value={wizName}
                  onChange={e => setWizName(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={wizMobile}
                  onChange={e => setWizMobile(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Offline Verification Status</label>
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
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Assigned Centre</label>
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
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Residential Address</label>
                <input
                  type="text"
                  required
                  value={wizAddress}
                  onChange={e => setWizAddress(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Primary Occupation / Trade</label>
                <input
                  type="text"
                  required
                  value={wizOccupation}
                  onChange={e => setWizOccupation(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Loan Cycle Selection</label>
                <select
                  required
                  value={wizCycle}
                  onChange={e => setWizCycle(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                >
                  {state.loanCycles.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.id === 'CYCLE-A' ? '- ₹10,200 / ₹12,500' : `- ₹${c.principal.toLocaleString('en-IN')}`} ({c.tenureWeeks} wks @ ₹{c.weeklyEmi}/wk)
                    </option>
                  ))}
                </select>
              </div>
              {wizCycle === 'CYCLE-A' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">
                    Cycle A Initial Amount
                  </label>
                  <select
                    required
                    value={wizInitialAmount}
                    onChange={e => setWizInitialAmount(Number(e.target.value))}
                    className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                  >
                    <option value={10200}>₹10,200 (20 wks @ ₹875/wk)</option>
                    <option value={12500}>₹12,500 (20 wks @ ₹875/wk)</option>
                  </select>
                </div>
              )}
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
                    <div className="bg-[#E8EFE5] px-3 py-2 text-sm font-bold text-[#202C24] border-b border-[#B6C9B2]">
                      {sec.title}
                    </div>
                    <div className="divide-y divide-[#E8EFE5] text-sm">
                      {sec.questions.map(q => (
                        <div key={q.id} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label htmlFor={`chk_q_${q.id}`} className="flex items-start gap-2 text-[#202C24] cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              id={`chk_q_${q.id}`}
                              checked={Boolean(wizCheckedMap[q.id])}
                              onChange={e => setWizCheckedMap(prev => ({ ...prev, [q.id]: e.target.checked }))}
                              className="mt-1 text-[#496B50] rounded border-[#B6C9B2] shrink-0"
                            />
                            <span>{q.text}</span>
                          </label>
                          <input
                            type="text"
                            aria-label={`Answer for ${q.text}`}
                            value={wizAnswersMap[q.id] || ''}
                            onChange={e => setWizAnswersMap(prev => ({ ...prev, [q.id]: e.target.value }))}
                            className="w-full sm:w-56 min-h-[38px] bg-[#E8EFE5]/50 border border-[#B6C9B2] rounded-lg px-2.5 py-1.5 text-sm text-[#202C24] placeholder:text-[#496B50]/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#496B50]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
            <h4 className="text-base font-bold text-[#202C24] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center shrink-0">2</span>
              In-Person Physical Visit Verification
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Field Visit Date</label>
                <input
                  type="date"
                  required
                  value={wizVisitDate}
                  onChange={e => setWizVisitDate(e.target.value)}
                  className="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#202C24] mb-1">Derived Credit Eligibility Score</label>
                <input
                  type="text"
                  readOnly
                  value="790 / 900 (Low Risk - Grade A)"
                  className="w-full bg-[#E8EFE5] border border-[#B6C9B2] rounded-xl p-2.5 font-bold text-[#496B50]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1.5">Agent Field Assessment &amp; Recommendation</label>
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
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={wizCertify}
                  onChange={e => setWizCertify(e.target.checked)}
                  className="text-[#496B50] rounded"
                />
                <span className="text-sm text-[#202C24] font-semibold">
                  I, {agent.name}, certify that I personally visited the borrower&apos;s home in Rameswaram and verified all details.
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <button type="submit" className="w-full sm:w-auto min-h-[44px] justify-center px-6 py-3 bg-[#202C24] text-white rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer">
              <span>Submit Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
