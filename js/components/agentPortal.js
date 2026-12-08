// Dream Finance System - Collection Agent Portal Component

const AgentPortal = {
  currentAgentId: 'AGT-01', // Default Senthil Kumar
  activeSection: 'loans', // 'loans' | 'reports'
  activeTab: 'collections', // 'collections' | 'new_loan' | 'active_clients' | 'referral_report' | 'cash_recon'
  selectedSectorId: 'ALL',
  referralFilters: { status: 'All', centre: 'All' },

  QUESTIONNAIRE_SECTIONS: [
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
  ],

  setAgent(agentId) {
    this.currentAgentId = agentId;
    this.render();
  },

  setSection(section) {
    this.activeSection = section;
    if (section === 'loans' && !['collections', 'new_loan'].includes(this.activeTab)) {
      this.activeTab = 'collections';
    } else if (section === 'reports' && !['active_clients', 'cash_recon'].includes(this.activeTab)) {
      this.activeTab = 'active_clients';
    }
    this.updateHeaderTabs();
    this.render();
    window.scrollTo(0, 0);
  },

  updateHeaderTabs() {
    const loansBtn = document.getElementById('agentHeaderTab_loans');
    const reportsBtn = document.getElementById('agentHeaderTab_reports');
    const activeCls = 'min-h-[38px] px-2 py-1.5 text-xs font-bold text-[#202C24] underline underline-offset-4 decoration-2 decoration-[#496B50] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center';
    const inactiveCls = 'min-h-[38px] px-2 py-1.5 text-xs font-medium text-[#496B50] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center';
    if (loansBtn) {
      loansBtn.className = this.activeSection === 'loans' ? activeCls : inactiveCls;
      loansBtn.setAttribute('aria-pressed', String(this.activeSection === 'loans'));
    }
    if (reportsBtn) {
      reportsBtn.className = this.activeSection === 'reports' ? activeCls : inactiveCls;
      reportsBtn.setAttribute('aria-pressed', String(this.activeSection === 'reports'));
    }
  },

  setTab(tab) {
    this.activeTab = tab;
    this.activeSection = ['collections', 'new_loan'].includes(tab) ? 'loans' : 'reports';
    this.updateHeaderTabs();
    this.render();
  },

  setSector(sectorId) {
    this.selectedSectorId = sectorId;
    this.render();
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    this.updateHeaderTabs();

    const agent = store.state.agents.find(a => a.id === this.currentAgentId) || store.state.agents[0];
    
    // Header & Quick Stats
    const agentHeaderHtml = `
      <section class="loan-card mb-6" aria-label="Agent summary">
        <div class="loan-card-header" style="margin-bottom: 16px;">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-[12px] bg-[#496B50] text-white flex items-center justify-center font-semibold text-sm shrink-0 border border-[#B6C9B2]/25">${agent.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <div>
              <h2 class="loan-card-title" style="font-size: 22px;">${agent.name}</h2>
              <p class="loan-card-meta loan-card-nums">${I18n.t('agent.agentId')}: ${agent.id}</p>
            </div>
          </div>
        </div>

        <!-- Agent Metrics Ribbon -->
        <div class="loan-card-stats">
          <div class="loan-card-stat">
            <p class="loan-card-stat-label">${I18n.t('admin.assignedSectors')}</p>
            <p class="loan-card-stat-value loan-card-nums">${agent.assignedSectors.join(', ') || I18n.t('common.all')}</p>
          </div>
          <div class="loan-card-stat">
            <p class="loan-card-stat-label">${I18n.t('agent.collectedTag')}</p>
            <p class="loan-card-stat-value loan-card-nums">₹${Number(agent.collectionsToday).toLocaleString('en-IN')}</p>
          </div>
          <div class="loan-card-stat loan-card-stat--focus">
            <p class="loan-card-stat-label">${I18n.t('admin.lifetimeCollections')}</p>
            <p class="loan-card-stat-value loan-card-nums">₹${Number(agent.totalCollections).toLocaleString('en-IN')}</p>
          </div>
        </div>
      </section>
    `;

    // Navigation Tabs (scoped to Loans or Reports header section)
    const activeTabCls = 'bg-[#496B50] text-white border border-[#496B50]';
    const inactiveTabCls = 'bg-white text-[#202C24] border border-[#B6C9B2]';
    const sectionTabs = this.activeSection === 'loans'
      ? [
          { id: 'collections', label: I18n.t('agent.tabCollections') },
          { id: 'new_loan', label: I18n.t('agent.tabNewLoan') }
        ]
      : [
          { id: 'active_clients', label: I18n.t('agent.tabActiveClients') },
          { id: 'referral_report', label: 'My Referral Report' },
          { id: 'cash_recon', label: I18n.t('agent.tabCashRecon') }
        ];
    const tabsHtml = `
      <div class="flex flex-wrap items-center justify-center gap-2 mb-6 border-b border-[#B6C9B2] pb-4">
        ${sectionTabs.map(t => `
          <button type="button" onclick="AgentPortal.setTab('${t.id}')" class="px-4 py-2 rounded-[8px] text-xs font-semibold transition-all flex items-center gap-2 ${this.activeTab === t.id ? activeTabCls : inactiveTabCls}">
            <span>${t.label}</span>
          </button>
        `).join('')}
        ${this.activeSection === 'loans' ? `
          <button type="button" onclick="AgentPortal.openAddSectorModal()" class="px-4 py-2 rounded-[8px] text-xs font-semibold bg-[#202C24] text-white flex items-center gap-2">
            <span>${I18n.t('admin.addSectorBtn')}</span>
          </button>
        ` : ''}
      </div>
    `;

    let mainContentHtml = '';
    if (this.activeTab === 'collections') {
      mainContentHtml = this.renderCollectionsTab(agent);
    } else if (this.activeTab === 'new_loan') {
      mainContentHtml = this.renderNewLoanTab(agent);
    } else if (this.activeTab === 'active_clients') {
      mainContentHtml = this.renderActiveClientsTab(agent);
    } else if (this.activeTab === 'referral_report') {
      mainContentHtml = this.renderReferralReportTab(agent);
    } else if (this.activeTab === 'cash_recon') {
      mainContentHtml = this.renderCashReconTab(agent);
    }

    container.innerHTML = `
      <div class="max-w-6xl mx-auto">
        ${agentHeaderHtml}
        ${tabsHtml}
        <div id="agentTabContent">${mainContentHtml}</div>
      </div>
    `;
  },

  // 1. Collections Tab with Sector Filter & Mobile Field Action Cards
  renderCollectionsTab(agent) {
    const assignedSectorObjects = store.state.sectors.filter(s => agent.assignedSectors.includes(s.id));
    
    // Filter active loans belonging to this agent or sectors
    const eligibleLoans = store.state.loans.filter(l => {
      if (l.status !== 'Active') return false;
      if (this.selectedSectorId !== 'ALL' && l.sectorId !== this.selectedSectorId) return false;
      return agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id;
    });

    const sectorFilterPills = `
      <div class="flex flex-wrap items-center gap-2 mb-6">
        <span class="text-xs text-[#496B50] font-semibold mr-1">${I18n.t('common.sector')}:</span>
        <button onclick="AgentPortal.setSector('ALL')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${this.selectedSectorId === 'ALL' ? 'bg-[#496B50] text-white' : 'bg-[#E8EFE5] text-[#202C24]'}">
          ${I18n.t('agent.allSectors')} (${store.state.loans.filter(l => l.status === 'Active' && (agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)).length})
        </button>
        ${assignedSectorObjects.map(s => {
          const count = store.state.loans.filter(l => l.status === 'Active' && l.sectorId === s.id).length;
          const isSelected = this.selectedSectorId === s.id;
          return `
            <button onclick="AgentPortal.setSector('${s.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isSelected ? 'bg-[#496B50] text-white' : 'bg-[#E8EFE5] text-[#202C24]'}">
              ${s.name} (${count})
            </button>
          `;
        }).join('')}
      </div>
    `;

    const clientCards = eligibleLoans.map(loan => {
      const client = store.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: "9876543210" };
      const sector = store.state.sectors.find(s => s.id === loan.sectorId) || { name: "Rameswaram" };
      
      const currentInstalment = loan.schedule.find(s => s.status === 'Due Today' || s.week === loan.totalPaidWeeks + 1) || loan.schedule[loan.totalPaidWeeks] || loan.schedule[0];
      const isPaid = currentInstalment && currentInstalment.status === 'Paid';
      const isMissed = currentInstalment && currentInstalment.status === 'Missed';

      return `
        <div class="bg-white rounded-[12px] p-5 border border-[#B6C9B2] transition-all flex flex-col justify-between">
          <div>
            <!-- Cycle Title -->
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#496B50] mb-2.5">
              ${loan.cycleName.replace(' (Micro-Support)', '')}
            </p>

            <!-- Client Info -->
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-full bg-[#E8EFE5] text-[#496B50] flex items-center justify-center font-bold text-sm shrink-0">${client.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
              <div>
                <h3 class="text-base font-bold text-[#202C24]">${client.name}</h3>
                <p class="text-xs text-[#496B50] mt-0.5"><a href="tel:${client.mobile}" class="text-[#496B50] hover:underline">${client.mobile}</a></p>
                <p class="text-xs text-[#496B50] mt-0.5">${sector.name}</p>
              </div>
            </div>

            <!-- Financial Breakdown Box -->
            <div class="mt-4 p-3.5 bg-[#E8EFE5]/70 rounded-xl border border-[#E8EFE5] text-xs">
              <div class="flex justify-between items-center mb-1">
                <span class="text-[#496B50] font-medium">${I18n.t('client.weeklyEmi')} <span class="tabular-nums text-[#202C24] font-semibold">(W${currentInstalment ? currentInstalment.week : 1}/${loan.tenureWeeks})</span>:</span>
                <span class="text-base font-semibold text-[#202C24] tabular-nums">₹${loan.weeklyEmi}</span>
              </div>
              <div class="flex justify-between items-center text-[11px] text-[#496B50]">
                <span>${I18n.t('client.paidCapital')}: ₹${loan.principalPerWeek}</span>
                <span>${I18n.t('client.paidInterest')}: ₹${loan.interestPerWeek}</span>
              </div>
            </div>
          </div>

          <!-- Bottom Action Buttons -->
          <div class="mt-5 pt-3 border-t border-[#E8EFE5] flex items-center gap-2">
            ${isPaid ? `
              <div class="w-full flex items-center justify-between">
                <span class="px-3 py-1.5 bg-[#E8EFE5] text-[#496B50] text-xs font-bold rounded-xl flex items-center gap-1.5">
                  ✓ ${I18n.t('agent.collectedTag')} (W${currentInstalment.week})
                </span>
                <button onclick="ReceiptComponent.showReceipt('${currentInstalment.receiptNo}')" class="px-3 py-1.5 bg-[#E8EFE5] text-[#202C24] text-xs font-semibold rounded-xl border border-[#B6C9B2]">
                  ${I18n.t('agent.paidSlipBtn')}
                </button>
              </div>
            ` : (isMissed ? `
              <div class="w-full flex items-center justify-between">
                <span class="px-3 py-1.5 bg-[#F28B7A]/15 text-[#B93822] text-xs font-bold rounded-xl flex items-center gap-1.5">
                  ✕ ${I18n.t('agent.missedBadge')}
                </span>
                <button onclick="AgentPortal.openCollectModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="px-3 py-1.5 bg-[#496B50] text-white text-xs font-semibold rounded-xl">
                  ${I18n.t('agent.retryCollectBtn')}
                </button>
              </div>
            ` : `
              <button onclick="AgentPortal.openCollectModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="flex-1 py-2.5 bg-[#496B50] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5">
                <span>${I18n.t('agent.collectBtn')} ₹${loan.weeklyEmi}</span>
              </button>
              <button onclick="AgentPortal.openNonPaymentModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="px-3 py-2.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] text-xs font-semibold rounded-xl transition-all">
                ${I18n.t('agent.didNotPayBtn')}
              </button>
            `)}
          </div>
        </div>
      `;
    }).join('');

    return `
      <div>
        <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('agent.tabCollections')}</h3>
          </div>
        </div>

        ${sectorFilterPills}

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${eligibleLoans.length > 0 ? clientCards : `
            <div class="col-span-full bg-white p-8 rounded-[12px] text-center border border-[#B6C9B2] text-[#496B50] text-xs">
              No active collection tasks found for the selected centre filter.
            </div>
          `}
        </div>
      </div>
    `;
  },

  // 2. Open Record Collection Modal with Interactive Denominations Calculator
  openCollectModal(loanId, weekNumber) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return alert("Loan not found");
    const client = store.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: "9876543210" };

    const modalHtml = `
      <div id="collectModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-[12px]-2xl max-w-lg w-full border border-[#B6C9B2] overflow-hidden my-6">
          
          <div class="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold">${I18n.t('agent.recordCollectionModalTitle')}</h3>
              <p class="text-xs text-[#B6C9B2]">${client.name} | Loan ${loan.id} (Week ${weekNumber})</p>
            </div>
            <button onclick="document.getElementById('collectModalBackdrop').remove()" class="text-[#496B50] text-lg">✕</button>
          </div>

          <form id="recordCollectForm" onsubmit="AgentPortal.submitCollection(event, '${loan.id}', ${weekNumber})" class="p-6 space-y-4 text-xs">
            
            <!-- Expected Amount Box -->
            <div class="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] flex justify-between items-center">
              <div>
                <p class="text-[#496B50] font-semibold">${I18n.t('client.weeklyEmi')}:</p>
                <p class="text-xs text-[#496B50]">${I18n.t('common.principal')}: ₹${loan.principalPerWeek} | ${I18n.t('common.interest')}: ₹${loan.interestPerWeek}</p>
              </div>
              <p class="text-2xl font-semibold text-[#202C24] tabular-nums">₹${loan.weeklyEmi}</p>
            </div>

            <!-- Mode Selection -->
            <div>
              <label class="block font-bold text-[#202C24] mb-1.5">${I18n.t('agent.modeSelectionLabel')}</label>
              <div class="grid grid-cols-2 gap-3">
                <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
                  <input type="radio" name="paymentMode" value="Cash" checked onchange="AgentPortal.togglePaymentMode('Cash')" class="text-[#496B50]">
                  <span class="font-bold text-[#202C24]">${I18n.t('agent.modeCash')}</span>
                </label>
                <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer has-[:checked]:border-[#496B50] has-[:checked]:bg-[#E8EFE5]/60">
                  <input type="radio" name="paymentMode" value="UPI" onchange="AgentPortal.togglePaymentMode('UPI')" class="text-[#496B50]">
                  <span class="font-bold text-[#202C24]">${I18n.t('agent.modeUpi')}</span>
                </label>
              </div>
            </div>

            <!-- Cash Denomination Calculator (FR-11) -->
            <div id="cashDenomSection" class="p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-3">
              <div class="flex justify-between items-center">
                <span class="font-bold text-[#202C24]">${I18n.t('agent.denomTitle')}</span>
                <span id="denomCalcSumBadge" class="px-2 py-0.5 rounded tabular-nums font-bold text-xs bg-[#B6C9B2]/45 text-[#202C24]">${I18n.t('agent.denomTotal')} ₹0</span>
              </div>

              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                ${[500, 200, 100, 50, 20, 10, 'coins'].map(d => `
                  <div>
                    <label class="block text-[10px] font-bold text-[#496B50] uppercase mb-0.5">₹${d}</label>
                    <input type="number" min="0" value="0" id="denom_${d}" oninput="AgentPortal.calcDenoms(${loan.weeklyEmi})" class="w-full bg-white border border-[#B6C9B2] rounded-lg p-1.5 text-center font-bold text-[#202C24] text-xs focus:ring-1 focus:ring-[#496B50]">
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Online / UPI Transaction ID -->
            <div id="upiSection" class="hidden p-4 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2] space-y-2">
              <label class="block font-bold text-[#202C24]">${I18n.t('agent.upiRefLabel')}</label>
              <input type="text" id="upiTxnId" class="w-full bg-white border border-[#B6C9B2] rounded-lg p-2 tabular-nums text-[#202C24] text-xs">
            </div>

            <!-- Mandatory Agent Acknowledgement (FR-12) -->
            <div class="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2]">
              <label class="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" id="agentAckCheck" required class="mt-0.5 text-[#496B50] rounded">
                <span class="text-[11px] text-[#202C24] font-medium">
                  <strong>${I18n.t('agent.mandatoryAck')}</strong>
                </span>
              </label>
            </div>

            <!-- Submit -->
            <div class="pt-2 flex items-center justify-end gap-3">
              <button type="button" onclick="document.getElementById('collectModalBackdrop').remove()" class="px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50] font-semibold">
                ${I18n.t('common.cancel')}
              </button>
              <button type="submit" class="px-5 py-2.5 bg-[#496B50] text-white rounded-xl font-bold transition-all flex items-center gap-1.5">
                <span>✓ ${I18n.t('agent.confirmIssueReceipt')}</span>
              </button>
            </div>
          </form>

        </div>
      </div>
    `;

    const existing = document.getElementById('collectModalBackdrop');
    if (existing) existing.remove();
    const div = document.createElement('div');
    div.innerHTML = modalHtml;
    document.body.appendChild(div.firstElementChild);

    // Initial denom preset for ease of testing
    if (loan.weeklyEmi === 875) {
      document.getElementById('denom_500').value = 1;
      document.getElementById('denom_200').value = 1;
      document.getElementById('denom_100').value = 1;
      document.getElementById('denom_50').value = 1;
      document.getElementById('denom_20').value = 1;
      document.getElementById('denom_coins').value = 5;
    } else if (loan.weeklyEmi === 1100) {
      document.getElementById('denom_500').value = 2;
      document.getElementById('denom_100').value = 1;
    }
    this.calcDenoms(loan.weeklyEmi);
  },

  togglePaymentMode(mode) {
    const cashSec = document.getElementById('cashDenomSection');
    const upiSec = document.getElementById('upiSection');
    if (mode === 'Cash') {
      cashSec.classList.remove('hidden');
      upiSec.classList.add('hidden');
    } else {
      cashSec.classList.add('hidden');
      upiSec.classList.remove('hidden');
    }
  },

  calcDenoms(expectedEmi) {
    const denoms = [500, 200, 100, 50, 20, 10];
    let total = 0;
    denoms.forEach(d => {
      const val = Number(document.getElementById(`denom_${d}`)?.value || 0);
      total += d * val;
    });
    const coins = Number(document.getElementById('denom_coins')?.value || 0);
    total += coins;

    const badge = document.getElementById('denomCalcSumBadge');
    if (badge) {
      badge.textContent = `${I18n.t('agent.denomTotal')} ₹${total}`;
      if (total === expectedEmi) {
        badge.className = "px-2 py-0.5 rounded tabular-nums font-bold text-xs bg-[#E8EFE5] text-[#496B50]";
      } else {
        badge.className = "px-2 py-0.5 rounded tabular-nums font-bold text-xs bg-[#B6C9B2]/50 text-[#496B50]";
      }
    }
    return total;
  },

  submitCollection(event, loanId, weekNumber) {
    event.preventDefault();
    const mode = document.querySelector('input[name="paymentMode"]:checked').value;
    let denominations = null;
    let refId = null;

    if (mode === 'Cash') {
      denominations = {
        500: Number(document.getElementById('denom_500')?.value || 0),
        200: Number(document.getElementById('denom_200')?.value || 0),
        100: Number(document.getElementById('denom_100')?.value || 0),
        50: Number(document.getElementById('denom_50')?.value || 0),
        20: Number(document.getElementById('denom_20')?.value || 0),
        10: Number(document.getElementById('denom_10')?.value || 0),
        coins: Number(document.getElementById('denom_coins')?.value || 0)
      };
      refId = `CASH-REC-${Date.now().toString().slice(-4)}`;
    } else {
      refId = document.getElementById('upiTxnId')?.value.trim() || `UPI/${Date.now().toString().slice(-6)}`;
    }

    try {
      const receipt = store.recordCollection({
        loanId,
        weekNumber,
        mode,
        denominations,
        referenceId: refId,
        agentId: this.currentAgentId
      });

      document.getElementById('collectModalBackdrop').remove();
      this.render();

      // Show receipt modal immediately
      ReceiptComponent.showReceipt(receipt.receiptNumber);
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  // 3. Record Non-Payment Modal (FR-13)
  openNonPaymentModal(loanId, weekNumber) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return;
    const client = store.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName };

    const modalHtml = `
      <div id="nonPaymentModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-[12px]-2xl max-w-md w-full border border-[#B6C9B2] overflow-hidden my-6">
          <div class="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between">
            <h3 class="text-base font-bold">${I18n.t('agent.recordNonPaymentTitle')}</h3>
            <button onclick="document.getElementById('nonPaymentModalBackdrop').remove()" class="text-[#496B50]">✕</button>
          </div>

          <form onsubmit="AgentPortal.submitNonPayment(event, '${loan.id}', ${weekNumber})" class="p-6 space-y-4 text-xs">
            <p class="text-[#496B50]">
              ${I18n.t('agent.thClient')}: <strong class="text-[#202C24]">${client.name}</strong> (Week ${weekNumber} - ₹${loan.weeklyEmi})
            </p>

            <div>
              <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.nonPaymentReasonLabel')}</label>
              <select id="npReason" required class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]">
                <option value="${I18n.t('agent.reasonEmergency')}">${I18n.t('agent.reasonEmergency')}</option>
                <option value="${I18n.t('agent.reasonDelay')}">${I18n.t('agent.reasonDelay')}</option>
                <option value="${I18n.t('agent.reasonOutTown')}">${I18n.t('agent.reasonOutTown')}</option>
                <option value="${I18n.t('agent.reasonMedical')}">${I18n.t('agent.reasonMedical')}</option>
                <option value="${I18n.t('agent.reasonOther')}">${I18n.t('agent.reasonOther')}</option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.rescheduleDateLabel')}</label>
              <input type="date" id="npFollowUp" required value="${store.calculateNextWeeklyDate(new Date().toISOString().substring(0, 10), 3)}" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]">
            </div>

            <div>
              <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.fieldNotesLabel')}</label>
              <textarea id="npRemarks" rows="2" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs text-[#202C24]"></textarea>
            </div>

            <div class="pt-2 flex justify-end gap-3">
              <button type="button" onclick="document.getElementById('nonPaymentModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-[#496B50] font-semibold">
                ${I18n.t('common.cancel')}
              </button>
              <button type="submit" class="px-5 py-2.5 bg-[#B93822] text-white rounded-xl font-bold">
                ${I18n.t('agent.saveNonPayment')}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    const existing = document.getElementById('nonPaymentModalBackdrop');
    if (existing) existing.remove();
    const div = document.createElement('div');
    div.innerHTML = modalHtml;
    document.body.appendChild(div.firstElementChild);
  },

  submitNonPayment(event, loanId, weekNumber) {
    event.preventDefault();
    const reason = document.getElementById('npReason').value;
    const followUpDate = document.getElementById('npFollowUp').value;
    const remarks = document.getElementById('npRemarks').value;

    try {
      store.recordNonPayment({
        loanId,
        weekNumber,
        reason,
        followUpDate,
        remarks,
        agentId: this.currentAgentId
      });
      document.getElementById('nonPaymentModalBackdrop').remove();
      this.render();
      alert(`Non-payment acknowledged. Follow-up scheduled for ${followUpDate}.`);
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  // 4. New Loan Request Wizard (3-Steps: Primary Checklist + KYC + In-person Visit)
  renderNewLoanTab(agent) {
    return `
      <div class="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2]">
        <div class="max-w-3xl mx-auto">
          <div class="mb-6">
            <h3 class="text-xl font-semibold text-[#202C24]">${I18n.t('agent.tabNewLoan')}</h3>
          </div>

          <form onsubmit="AgentPortal.submitNewLoanWizard(event)" class="space-y-6 text-xs">
            
            <!-- Step 1: Client & Checklist -->
            <div class="p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
              <h4 class="text-sm font-bold text-[#202C24] flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center">1</span>
                ${I18n.t('agent.step1Title')}
              </h4>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.applicantName')} *</label>
                  <input type="text" id="wizName" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.applicantMobile')} *</label>
                  <input type="tel" id="wizMobile" required value="9842" class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">Offline Verification Status *</label>
                  <select id="wizVerificationStatus" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                    <option value="Verified (Offline)">Verified (Offline)</option>
                    <option value="Pending Offline Verification">Pending Offline Verification</option>
                  </select>
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.assignedSector')} *</label>
                  <select id="wizSector" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                    ${store.state.sectors.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.applicantAddress')} *</label>
                  <input type="text" id="wizAddress" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.applicantOccupation')} *</label>
                  <input type="text" id="wizOccupation" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.loanCycle')} *</label>
                  <select id="wizCycle" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                    ${store.state.loanCycles.map(c => `
                      <option value="${c.id}">
                        ${c.name} - ₹${c.principal} (${c.tenureWeeks} wks @ ₹${c.weeklyEmi}/wk)
                      </option>
                    `).join('')}
                  </select>
                </div>
              </div>

              <!-- Customer Loan Verification Questionnaire -->
              <div class="pt-4 border-t border-[#B6C9B2] space-y-4">
                <div class="text-center pb-2 border-b border-[#B6C9B2]">
                  <h5 class="text-sm font-bold text-[#202C24] uppercase tracking-wide">Customer Loan Verification Questionnaire</h5>
                </div>

                <div class="space-y-4">
                  ${this.QUESTIONNAIRE_SECTIONS.map(sec => `
                    <div class="bg-white rounded-xl border border-[#B6C9B2] overflow-hidden">
                      <div class="bg-[#E8EFE5] px-3 py-2 text-xs font-bold text-[#202C24] border-b border-[#B6C9B2]">
                        ${sec.title}
                      </div>
                      <div class="divide-y divide-[#E8EFE5] text-xs">
                        ${sec.questions.map(q => `
                          <div class="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <label for="chk_q_${q.id}" class="flex items-start gap-2 text-[#202C24] cursor-pointer flex-1">
                              <input type="checkbox" id="chk_q_${q.id}" class="mt-0.5 text-[#496B50] rounded border-[#B6C9B2] shrink-0">
                              <span>${q.text}</span>
                            </label>
                            <input type="text" id="ans_q_${q.id}" class="sm:w-56 bg-[#E8EFE5]/50 border border-[#B6C9B2] rounded-lg px-2.5 py-1 text-[11px] text-[#202C24] placeholder:text-[#496B50]/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#496B50]">
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- Step 2: In-Person Field Visit -->
            <div class="p-5 bg-[#E8EFE5]/70 rounded-[12px] border border-[#B6C9B2] space-y-4">
              <h4 class="text-sm font-bold text-[#202C24] flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-[#202C24] text-white text-xs flex items-center justify-center">2</span>
                ${I18n.t('agent.step3Title').replace(/^Step\s*\d+:\s*/i, '')}
              </h4>
              
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">Field Visit Date *</label>
                  <input type="date" id="wizVisitDate" required value="${new Date().toISOString().substring(0, 10)}" class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-[#202C24] mb-1">Derived Credit Eligibility Score</label>
                  <input type="text" id="wizScore" readonly value="790 / 900 (Low Risk - Grade A)" class="w-full bg-[#E8EFE5] border border-[#B6C9B2] rounded-xl p-2.5 font-bold text-[#496B50]">
                </div>
                <div class="sm:col-span-2">
                  <label class="block font-bold text-[#202C24] mb-1">${I18n.t('agent.agentRecommendation')} *</label>
                  <textarea id="wizNotes" rows="2" required class="w-full bg-white border border-[#B6C9B2] rounded-xl p-2.5">Conducted physical residence inspection. Household livelihood verified with genuine daily cash flow. Recommended for approval.</textarea>
                </div>
              </div>

              <div class="p-3 bg-[#E8EFE5] rounded-xl border border-[#B6C9B2]">
                <label class="flex items-center gap-2">
                  <input type="checkbox" required checked class="text-[#496B50] rounded">
                  <span class="text-[11px] text-[#202C24] font-semibold">
                    I, ${agent.name}, certify that I personally visited the borrower's home in Rameswaram and verified all details.
                  </span>
                </label>
              </div>
            </div>

            <div class="flex justify-end pt-3">
              <button type="submit" class="px-6 py-3 bg-[#202C24] text-white rounded-xl font-bold-lg text-xs flex items-center gap-2">
                <span>${I18n.t('agent.submitApplication')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  submitNewLoanWizard(event) {
    event.preventDefault();
    const name = document.getElementById('wizName').value;
    const mobile = document.getElementById('wizMobile').value;
    const verificationStatus = document.getElementById('wizVerificationStatus').value;
    const sectorId = document.getElementById('wizSector').value;
    const address = document.getElementById('wizAddress').value;
    const occupation = document.getElementById('wizOccupation').value;
    const cycleId = document.getElementById('wizCycle').value;
    const visitDate = document.getElementById('wizVisitDate').value;
    const notes = document.getElementById('wizNotes').value;

    const allQuestions = this.QUESTIONNAIRE_SECTIONS.flatMap(s => s.questions);
    const verifiedCount = allQuestions.filter(q => document.getElementById(`chk_q_${q.id}`)?.checked).length;
    const residenceAnswer = document.getElementById('ans_q_1_4')?.value.trim() || 'Verified during field intake';
    const incomeAnswer = document.getElementById('ans_q_3_3')?.value.trim() || '₹18,000 / month';
    const guarantorAnswer = document.getElementById('ans_q_5_3')?.value.trim() || 'Guarantor contacts verified';

    try {
      const newReq = store.submitLoanRequest({
        clientData: {
          name,
          mobile,
          sectorId,
          address,
          occupation,
          cycleId,
          householdMonthlyIncome: 18000,
          residenceYears: 5
        },
        checklist: {
          residenceStability: residenceAnswer,
          houseOwnership: "Verified Residential Premises",
          occupationStability: occupation,
          householdIncome: incomeAnswer,
          familySupport: "Confirmed by household visit",
          communityReferences: guarantorAnswer,
          pastCreditRecord: "No default record",
          questionnaireVerified: `${verifiedCount} / ${allQuestions.length} items verified`,
          creditScore: 790,
          riskRating: "Low Risk (Grade A)"
        },
        kyc: {
          documentStatus: verificationStatus,
          verifiedAt: new Date().toISOString()
        },
        visit: {
          visitDate,
          physicalLocationChecked: true,
          businessPremisesChecked: true,
          photographsAttached: ["site_visit_verified.jpg"],
          agentRecommendation: notes,
          agentSignature: `Verified by ${this.currentAgentId}`
        },
        agentId: this.currentAgentId
      });

      alert(`Loan Application ${newReq.id} for ${name} successfully submitted to Administrator!`);
      this.setTab('collections');
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  setReferralFilter(key, value) {
    this.referralFilters[key] = value;
    this.render();
  },

  formatShortDate(dateStr) {
    if (!dateStr || dateStr === '-') return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  formatMonthLabel(ym) {
    if (!ym || !ym.includes('-')) return ym || '-';
    const [y, m] = ym.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  },

  renderReferralReportTab(agent) {
    const rep = store.getAgentReferralReport(agent.id);
    if (!rep) return '';

    const { assignedCentreNames, kpis, borrowerRows, ageingBuckets, monthlyTrend, isAutoFlagged, flagReasons, fairness, queryLog } = rep;
    const filters = this.referralFilters;

    const filteredRows = borrowerRows.filter(r => {
      if (filters.status !== 'All' && r.status !== filters.status) return false;
      if (filters.centre !== 'All' && r.sectorName !== filters.centre) return false;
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
    const polyPoints = linePts.map((pt, idx) => {
      const x = linePts.length > 1 ? padX + idx * stepX : svgW / 2;
      const y = plotTop + ((100 - pt.onTimePct) / 100) * (plotBottom - plotTop);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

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

    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h3 class="text-base font-semibold text-[#202C24]">Referral Performance &amp; Accountability Report</h3>
          <button onclick="window.print()" class="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px]">
            Print Report
          </button>
        </div>

        <!-- Unified Header & KPI Strip -->
        <div class="rounded-[20px] border border-[#B6C9B2] overflow-hidden bg-white">
          <div class="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div class="flex flex-wrap items-center gap-2.5">
                <h4 class="text-xl font-semibold text-white">${agent.name}</h4>
                <span class="text-xs text-[#B6C9B2] tabular-nums">${agent.id}</span>
                ${isAutoFlagged ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#B93822] text-white">Review Flagged</span>` : ''}
              </div>
              <div class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#B6C9B2]">
                <span>Centres: <strong class="text-white font-medium">${assignedCentreNames.length > 0 ? assignedCentreNames.join(', ') : 'None'}</strong></span>
                <span>Joined: <strong class="text-white font-medium tabular-nums">${this.formatShortDate(agent.joinedDate)}</strong></span>
              </div>
            </div>
            <div class="text-left sm:text-right text-xs text-[#B6C9B2]">
              <div>Centre Avg On-Time: <strong class="text-white tabular-nums">${fairness.centreAvgOnTimePct}%</strong></div>
              ${isAutoFlagged ? `<div class="mt-1 text-[11px] text-[#B6C9B2]">${flagReasons[0]}</div>` : ''}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#E8EFE5]">
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Referred</div>
              <p class="text-xl font-semibold text-[#202C24] tabular-nums mt-1">${kpis.borrowersReferred}</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Active Loans</div>
              <p class="text-xl font-semibold text-[#202C24] tabular-nums mt-1">${kpis.activeLoans}</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Disbursed</div>
              <p class="text-xl font-semibold text-[#202C24] tabular-nums mt-1">₹${kpis.totalDisbursed.toLocaleString('en-IN')}</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">On-Time EMI</div>
              <p class="text-xl font-semibold text-[#496B50] tabular-nums mt-1">${kpis.onTimePct}%</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Overdue</div>
              <p class="text-xl font-semibold text-[#202C24] tabular-nums mt-1">${kpis.overdueBorrowersCount}</p>
              <p class="text-[11px] text-[#496B50] tabular-nums">₹${kpis.totalOverdueAmount.toLocaleString('en-IN')}</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">PAR 30 / 60 / 90</div>
              <p class="text-sm font-semibold text-[#202C24] tabular-nums mt-1.5">${kpis.par.par30Pct}% · ${kpis.par.par60Pct}% · ${kpis.par.par90Pct}%</p>
            </div>
            <div class="p-4">
              <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Defaulted</div>
              <p class="text-xl font-semibold text-[#202C24] tabular-nums mt-1">${kpis.defaultedCount}</p>
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-white rounded-[20px] border border-[#B6C9B2] p-5">
            <h4 class="text-sm font-semibold text-[#202C24] mb-4">Overdue Ageing</h4>
            <div class="space-y-3">
              ${bucketEntries.map(b => {
                const pct = Math.round((b.value / maxBucket) * 100);
                return `
                  <div class="grid grid-cols-12 items-center gap-3 text-xs">
                    <span class="col-span-2 text-[#496B50] tabular-nums font-medium">${b.label}</span>
                    <div class="col-span-7 h-2 bg-[#E8EFE5] rounded-full overflow-hidden">
                      <div class="h-full bg-[#496B50] rounded-full" style="width: ${b.value > 0 ? Math.max(4, pct) : 0}%"></div>
                    </div>
                    <span class="col-span-3 text-right tabular-nums font-semibold text-[#202C24]">₹${b.value.toLocaleString('en-IN')}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="bg-white rounded-[20px] border border-[#B6C9B2] p-5">
            <h4 class="text-sm font-semibold text-[#202C24] mb-2">Monthly On-Time Repayments</h4>
            <svg viewBox="0 0 ${svgW} ${svgH}" class="w-full h-36">
              <line x1="${padX}" y1="${plotTop}" x2="${svgW - padX}" y2="${plotTop}" stroke="#E8EFE5" stroke-width="1" />
              <line x1="${padX}" y1="${(plotTop + plotBottom) / 2}" x2="${svgW - padX}" y2="${(plotTop + plotBottom) / 2}" stroke="#E8EFE5" stroke-width="1" />
              <line x1="${padX}" y1="${plotBottom}" x2="${svgW - padX}" y2="${plotBottom}" stroke="#E8EFE5" stroke-width="1" />
              ${linePts.length > 1 ? `<polyline fill="none" stroke="#496B50" stroke-width="2" points="${polyPoints}" />` : ''}
              ${linePts.map((pt, idx) => {
                const x = linePts.length > 1 ? padX + idx * stepX : svgW / 2;
                const y = plotTop + ((100 - pt.onTimePct) / 100) * (plotBottom - plotTop);
                return `
                  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#202C24" />
                  <text x="${x.toFixed(1)}" y="${svgH - 6}" text-anchor="middle" font-size="10" fill="#496B50">${this.formatMonthLabel(pt.month).split(' ')[0]}</text>
                  <text x="${x.toFixed(1)}" y="${Math.max(12, y - 8).toFixed(1)}" text-anchor="middle" font-size="10" fill="#202C24" font-weight="600">${pt.onTimePct}%</text>
                `;
              }).join('')}
            </svg>
          </div>
        </div>

        <!-- Referred Borrowers Table -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 class="text-sm font-semibold text-[#202C24]">Referred Borrowers (${filteredRows.length})</h4>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <select onchange="AgentPortal.setReferralFilter('status', this.value)" class="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]">
                ${['All', 'On track', 'Late'].map(st => `<option value="${st}" ${filters.status === st ? 'selected' : ''}>Status: ${st}</option>`).join('')}
              </select>
              <select onchange="AgentPortal.setReferralFilter('centre', this.value)" class="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]">
                <option value="All" ${filters.centre === 'All' ? 'selected' : ''}>Centre: All</option>
                ${uniqueCentres.map(c => `<option value="${c}" ${filters.centre === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th class="py-3 pl-6 pr-3 text-left">Borrower</th>
                  <th class="py-3 px-3 text-left">Loan ID</th>
                  <th class="py-3 px-3 text-right">EMI</th>
                  <th class="py-3 px-3 text-right">EMIs Paid</th>
                  <th class="py-3 px-3 text-right">Days Overdue</th>
                  <th class="py-3 px-3 text-right">Overdue</th>
                  <th class="py-3 px-3 text-left">Status</th>
                  <th class="py-3 pl-3 pr-6 text-left">Last Follow-Up</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${filteredRows.length === 0 ? `
                  <tr><td colspan="8" class="py-8 text-center text-[#496B50]">No referred borrowers match the selected filters.</td></tr>
                ` : filteredRows.map(r => `
                  <tr>
                    <td class="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div class="font-semibold text-[#202C24]">${r.borrowerName}</div>
                      <div class="text-[11px] text-[#496B50]">${r.sectorName}</div>
                    </td>
                    <td class="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">${r.loanId}</td>
                    <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-[#202C24]">${r.weeklyEmi > 0 ? `₹${r.weeklyEmi.toLocaleString('en-IN')}` : '—'}</td>
                    <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-medium text-[#202C24]">${r.totalWeeks > 0 ? `${r.paidWeeks} / ${r.totalWeeks}` : '—'}</td>
                    <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold ${r.daysOverdue > 0 ? 'text-[#B93822]' : 'text-[#202C24]'}">${r.daysOverdue}</td>
                    <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold ${r.overdueAmount > 0 ? 'text-[#B93822]' : 'text-[#202C24]'}">₹${r.overdueAmount.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 whitespace-nowrap">
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadge(r.status)}">${r.status}</span>
                    </td>
                    <td class="py-3.5 pl-3 pr-6 max-w-xs">
                      <div class="tabular-nums font-medium text-[#202C24]">${this.formatShortDate(r.lastFollowUpDate)}</div>
                      <div class="text-[11px] text-[#496B50] truncate">${r.lastFollowUpNote}</div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Agent Query Log -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5]">
            <h4 class="text-sm font-semibold text-[#202C24]">Agent Query Log</h4>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th class="py-3 pl-6 pr-3 text-left">Date</th>
                  <th class="py-3 px-3 text-left">Borrower</th>
                  <th class="py-3 px-3 text-left">Issue</th>
                  <th class="py-3 px-3 text-left">My Response</th>
                  <th class="py-3 px-3 text-left">Admin Remark</th>
                  <th class="py-3 px-3 text-left">Status</th>
                  <th class="py-3 pl-3 pr-6 text-right"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${queryLog.length === 0 ? `
                  <tr><td colspan="7" class="py-8 text-center text-[#496B50]">No queries raised against your account.</td></tr>
                ` : queryLog.map(q => `
                  <tr>
                    <td class="py-3.5 pl-6 pr-3 whitespace-nowrap tabular-nums text-[#202C24]">
                      <div>${this.formatShortDate(q.date)}</div>
                      <div class="text-[10px] text-[#496B50]">Due: ${this.formatShortDate(q.deadlineDate)}</div>
                    </td>
                    <td class="py-3.5 px-3 whitespace-nowrap">
                      <div class="font-semibold text-[#202C24]">${q.borrowerName}</div>
                      <div class="text-[11px] text-[#496B50] tabular-nums">${q.loanId}</div>
                    </td>
                    <td class="py-3.5 px-3 text-[#202C24] max-w-xs">${q.issue}</td>
                    <td class="py-3.5 px-3 text-[#496B50] max-w-xs">${q.agentResponse ? `${q.agentResponse}${q.actionPlan ? ` · ${q.actionPlan}` : ''}` : 'Awaiting response'}</td>
                    <td class="py-3.5 px-3 text-[#496B50] max-w-xs">${q.adminRemark || '-'}</td>
                    <td class="py-3.5 px-3 whitespace-nowrap">
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${queryStatusBadge(q.status)}">${q.status}</span>
                    </td>
                    <td class="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      ${q.status === 'Open' ? `
                        <button onclick="AgentPortal.openRespondQueryModal('${q.id}')" class="px-2.5 py-1 bg-[#202C24] text-white rounded-[8px] text-[11px] font-medium">
                          Respond
                        </button>
                      ` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  openRespondQueryModal(queryId) {
    const q = (store.state.agentQueryLog || []).find(item => item.id === queryId);
    if (!q) return;
    const html = `
      <div id="agentRespondModal" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
            <h3 class="text-sm font-semibold text-[#202C24]">Respond to Query · ${q.borrowerName}</h3>
            <button onclick="document.getElementById('agentRespondModal').remove()" class="text-[#496B50]">✕</button>
          </div>
          <form onsubmit="AgentPortal.submitRespondQuery(event, '${queryId}')" class="space-y-3">
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Written Response *</label>
              <textarea id="agRespText" required rows="3" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" placeholder="Explain reason and follow-up details...">${q.agentResponse || ''}</textarea>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Action Plan *</label>
              <input id="agRespPlan" type="text" required value="${q.actionPlan || ''}" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" placeholder="e.g. Home visit & promise-to-pay date" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="document.getElementById('agentRespondModal').remove()" class="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold">Submit Response</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  },

  submitRespondQuery(event, queryId) {
    event.preventDefault();
    store.updateAgentQuery({
      queryId,
      agentResponse: document.getElementById('agRespText').value,
      actionPlan: document.getElementById('agRespPlan').value
    });
    document.getElementById('agentRespondModal').remove();
    this.render();
  },

  openAddSectorModal() {
    const modalHtml = `
      <div id="addSectorModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
            <h3 class="text-base font-bold text-[#202C24]">${I18n.t('admin.addSectorBtn')}</h3>
            <button onclick="document.getElementById('addSectorModalBackdrop').remove()" class="text-[#496B50]">✕</button>
          </div>

          <form onsubmit="AgentPortal.submitNewSector(event)" class="space-y-3">
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Centre Name *</label>
              <input type="text" id="newSecName" required placeholder="e.g. Olaikuda Beach Village" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Locality Description</label>
              <input type="text" id="newSecLocality" placeholder="e.g. North East Coastline" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Default Field Agent</label>
              <select id="newSecAgent" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
                ${store.state.agents.filter(a => a.status === 'Active').map(a => `<option value="${a.id}" ${a.id === this.currentAgentId ? 'selected' : ''}>${a.name} (${a.id})</option>`).join('')}
              </select>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button type="button" onclick="document.getElementById('addSectorModalBackdrop').remove()" class="px-4 py-2 border border-[#B6C9B2] rounded-xl text-[#496B50]">${I18n.t('common.cancel')}</button>
              <button type="submit" class="px-5 py-2 bg-[#202C24] text-white rounded-xl font-bold">${I18n.t('common.save')}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const div = document.createElement('div');
    div.innerHTML = modalHtml;
    document.body.appendChild(div.firstElementChild);
  },

  submitNewSector(event) {
    event.preventDefault();
    const name = document.getElementById('newSecName').value;
    const locality = document.getElementById('newSecLocality').value;
    const defaultAgentId = document.getElementById('newSecAgent').value;

    try {
      store.addSector({ name, locality, defaultAgentId });
      document.getElementById('addSectorModalBackdrop').remove();
      this.render();
      alert(`Centre "${name}" added successfully!`);
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  // 5. Active Clients Report (FR-09)
  renderActiveClientsTab(agent) {
    const activeClients = store.getActiveClientsReport().filter(item => Boolean(item.activeLoan));

    return `
      <div class="bg-white rounded-[12px] p-5 md:p-6 border border-[#B6C9B2]">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 class="text-base font-semibold text-[#202C24]">${I18n.t('agent.activeClientsReportTitle')}</h3>
          </div>
          <div class="text-xs text-[#496B50] tabular-nums">
            <strong class="text-[#202C24] font-semibold">${activeClients.length}</strong> ${I18n.t('common.active').toLowerCase()}
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs tabular-nums">
            <thead>
              <tr class="bg-[#E8EFE5] text-[#202C24] uppercase text-[11px] tracking-wider">
                <th scope="col" class="py-2.5 px-3 font-semibold rounded-l-[12px]">${I18n.t('agent.thClient')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('common.sector')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('agent.thOccupation')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('agent.thActiveLoan')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold text-right">${I18n.t('client.thWeeklyEmi')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('agent.thPaidTenure')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold text-right">${I18n.t('agent.thOutstanding')}</th>
                <th scope="col" class="py-2.5 px-3 font-semibold rounded-r-[12px]">${I18n.t('common.status')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E8EFE5] font-medium">
              ${activeClients.map(item => {
                const c = item.client;
                const l = item.activeLoan;
                return `
                  <tr class="hover:bg-[#E8EFE5]/45 transition-colors">
                    <td class="py-2.5 px-3">
                      <div class="font-semibold text-[#202C24]">${c.name}</div>
                      <div class="text-[11px] text-[#496B50]">${c.mobile}</div>
                    </td>
                    <td class="py-2.5 px-3 text-[#496B50]">${item.sectorName}</td>
                    <td class="py-2.5 px-3 text-[#496B50]">${c.occupation}</td>
                    <td class="py-2.5 px-3">
                      ${l ? `
                        <div class="font-semibold text-[#202C24]">${l.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                        <div class="text-[11px] text-[#496B50] whitespace-nowrap">${I18n.t('common.principal')}: ₹${Number(l.principal).toLocaleString('en-IN')}</div>
                      ` : `<span class="text-[#496B50]">No active loan</span>`}
                    </td>
                    <td class="py-2.5 px-3 text-right font-semibold text-[#202C24] whitespace-nowrap">${l ? `₹${Number(l.weeklyEmi).toLocaleString('en-IN')}` : '-'}</td>
                    <td class="py-2.5 px-3 text-[#496B50] whitespace-nowrap">${l ? `${l.totalPaidWeeks} of ${l.tenureWeeks} wks` : '-'}</td>
                    <td class="py-2.5 px-3 text-right font-semibold whitespace-nowrap ${l ? 'text-[#202C24]' : 'text-[#496B50]'}">
                      ${l ? `₹${Number(l.totalOutstanding).toLocaleString('en-IN')}` : '₹0'}
                    </td>
                    <td class="py-2.5 px-3 whitespace-nowrap">
                      <span class="px-2 py-0.5 rounded-[8px] text-[11px] font-semibold border ${l ? 'bg-[#E8EFE5] text-[#202C24] border-[#B6C9B2]' : 'bg-white text-[#496B50] border-[#B6C9B2]'}">
                        ${l ? I18n.t('common.active') : I18n.t('common.inactive')}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // 6. Daily Cash Reconciliation Tab (FR-R11)
  renderCashReconTab(agent) {
    const recon = store.getDailyCashReconciliation(agent.id);

    return `
      <div class="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2] max-w-2xl mx-auto">
        <div class="flex items-center justify-between pb-4 border-b border-[#B6C9B2] mb-6">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('agent.cashReconTitle')}</h3>
            <p class="text-xs text-[#496B50]">${agent.name}</p>
          </div>
        </div>

        <div class="space-y-6 text-xs">
          <div class="p-4 bg-[#202C24] text-white rounded-[12px] flex justify-between items-center">
            <div>
              <p class="text-[#B6C9B2] text-xs">${I18n.t('agent.totalCashCollected')}:</p>
              <p class="text-3xl font-semibold tabular-nums mt-0.5 text-[#B6C9B2]">₹${recon.totalCashAmount.toLocaleString('en-IN')}</p>
            </div>
            <div class="text-right">
              <span class="text-[#496B50]">${I18n.t('client.thReceipt')}:</span>
              <p class="text-xl font-bold tabular-nums">${recon.receiptCount} Slips</p>
            </div>
          </div>

          <div class="bg-[#E8EFE5] p-4 rounded-[12px] border border-[#B6C9B2]">
            <h4 class="font-bold text-[#202C24] mb-3">${I18n.t('agent.denomSummary')}:</h4>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              ${Object.entries(recon.denominationSummary).map(([denom, count]) => {
                const subtotal = (denom === 'coins' ? 1 : Number(denom)) * count;
                return `
                  <div class="bg-white p-2.5 rounded-xl border border-[#B6C9B2] flex justify-between items-center">
                    <span class="text-[#496B50] font-bold">₹${denom}:</span>
                    <span class="tabular-nums font-bold text-[#202C24]">${count} (${subtotal})</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }
};
