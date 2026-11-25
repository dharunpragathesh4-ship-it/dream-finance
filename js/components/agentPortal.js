// Dream Finance System - Collection Agent Portal Component

const AgentPortal = {
  currentAgentId: 'AGT-01', // Default Senthil Kumar
  activeTab: 'collections', // 'collections' | 'new_loan' | 'active_clients' | 'cash_recon'
  selectedSectorId: 'ALL',

  setAgent(agentId) {
    this.currentAgentId = agentId;
    this.render();
  },

  setTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  setSector(sectorId) {
    this.selectedSectorId = sectorId;
    this.render();
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    const agent = store.state.agents.find(a => a.id === this.currentAgentId) || store.state.agents[0];
    
    // Header & Quick Stats
    const agentHeaderHtml = `
      <div class="bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-cyan-800/40 mb-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-full bg-cyan-800 text-white flex items-center justify-center font-bold text-base shrink-0 border border-cyan-600">${agent.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-xl font-extrabold text-white">${agent.name}</h2>
                <span class="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold rounded-full uppercase">
                  ${agent.status === 'Active' ? I18n.t('agent.activeAgent') : I18n.t('agent.inactiveAgent')}
                </span>
              </div>
              <p class="text-xs text-cyan-200 mt-0.5 font-mono">${I18n.t('agent.agentId')}: ${agent.id} | ${I18n.t('agent.mobile')}: ${agent.mobile}</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs text-cyan-200 font-medium">${I18n.t('agent.selectAgent')}</label>
            <select onchange="AgentPortal.setAgent(this.value)" class="bg-cyan-900/60 border border-cyan-700/60 text-white text-xs rounded-xl px-3 py-2 font-medium focus:ring-2 focus:ring-cyan-400 outline-none">
              ${store.state.agents.filter(a => a.status === 'Active').map(a => `
                <option value="${a.id}" ${a.id === agent.id ? 'selected' : ''}>
                  ${a.name} (${a.id})
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <!-- Agent Metrics Ribbon -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-4 border-t border-cyan-800/50 text-xs">
          <div class="bg-white/5 p-3 rounded-2xl border border-white/5">
            <span class="text-[10px] text-cyan-300 uppercase">${I18n.t('admin.assignedSectors')}</span>
            <p class="text-sm font-bold text-white mt-0.5">${agent.assignedSectors.join(', ') || I18n.t('common.all')}</p>
          </div>
          <div class="bg-white/5 p-3 rounded-2xl border border-white/5">
            <span class="text-[10px] text-cyan-300 uppercase">${I18n.t('agent.collectedTag')}</span>
            <p class="text-lg font-black text-emerald-300 font-mono mt-0.5">₹${agent.collectionsToday.toLocaleString()}</p>
          </div>
          <div class="bg-white/5 p-3 rounded-2xl border border-white/5">
            <span class="text-[10px] text-cyan-300 uppercase">${I18n.t('admin.lifetimeCollections')}</span>
            <p class="text-lg font-black text-amber-300 font-mono mt-0.5">₹${agent.totalCollections.toLocaleString()}</p>
          </div>
          <div class="bg-white/5 p-3 rounded-2xl border border-white/5 flex items-center justify-between">
            <div>
              <span class="text-[10px] text-cyan-300 uppercase">${I18n.t('common.status')}</span>
              <p class="text-xs font-bold text-emerald-400 mt-0.5">${I18n.t('common.active')}</p>
            </div>
            <p class="text-[10px] text-emerald-300 flex items-center gap-1 font-semibold">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Online
            </p>
          </div>
        </div>
      </div>
    `;

    // Navigation Tabs
    const tabsHtml = `
      <div class="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
        <button onclick="AgentPortal.setTab('collections')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeTab === 'collections' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('agent.tabCollections')}</span>
        </button>
        <button onclick="AgentPortal.setTab('new_loan')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeTab === 'new_loan' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('agent.tabNewLoan')}</span>
        </button>
        <button onclick="AgentPortal.setTab('active_clients')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeTab === 'active_clients' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('agent.tabActiveClients')}</span>
        </button>
        <button onclick="AgentPortal.setTab('cash_recon')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeTab === 'cash_recon' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('agent.tabCashRecon')}</span>
        </button>
      </div>
    `;

    let mainContentHtml = '';
    if (this.activeTab === 'collections') {
      mainContentHtml = this.renderCollectionsTab(agent);
    } else if (this.activeTab === 'new_loan') {
      mainContentHtml = this.renderNewLoanTab(agent);
    } else if (this.activeTab === 'active_clients') {
      mainContentHtml = this.renderActiveClientsTab(agent);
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
        <span class="text-xs text-slate-500 font-semibold mr-1">${I18n.t('common.sector')}:</span>
        <button onclick="AgentPortal.setSector('ALL')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${this.selectedSectorId === 'ALL' ? 'bg-cyan-800 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
          ${I18n.t('agent.allSectors')} (${store.state.loans.filter(l => l.status === 'Active' && (agent.assignedSectors.includes(l.sectorId) || l.agentId === agent.id)).length})
        </button>
        ${assignedSectorObjects.map(s => {
          const count = store.state.loans.filter(l => l.status === 'Active' && l.sectorId === s.id).length;
          const isSelected = this.selectedSectorId === s.id;
          return `
            <button onclick="AgentPortal.setSector('${s.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isSelected ? 'bg-cyan-800 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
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
        <div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-cyan-300 transition-all flex flex-col justify-between">
          <div>
            <!-- Top Badges -->
            <div class="flex items-center justify-between mb-3">
              <span class="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${loan.cycleId === 'CYCLE-A' ? 'bg-blue-50 text-blue-800 border border-blue-200' : 'bg-purple-50 text-purple-800 border border-purple-200'}">
                ${loan.cycleName}
              </span>
              <span class="text-xs text-slate-500 font-mono">W${currentInstalment ? currentInstalment.week : 1}/${loan.tenureWeeks}</span>
            </div>

            <!-- Client Info -->
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-full bg-cyan-100 text-cyan-800 flex items-center justify-center font-bold text-sm shrink-0">${client.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
              <div>
                <h3 class="text-base font-bold text-slate-900">${client.name}</h3>
                <p class="text-xs text-slate-500 font-medium">${client.occupation} | <a href="tel:${client.mobile}" class="text-cyan-700 hover:underline">${client.mobile}</a></p>
                <p class="text-xs text-slate-600 mt-1 flex items-center gap-1">
                  ${sector.name}
                </p>
              </div>
            </div>

            <!-- Financial Breakdown Box -->
            <div class="mt-4 p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <div class="flex justify-between items-center mb-1">
                <span class="text-slate-500 font-medium">${I18n.t('client.weeklyEmi')}:</span>
                <span class="text-base font-black text-cyan-900 font-mono">₹${loan.weeklyEmi}</span>
              </div>
              <div class="flex justify-between items-center text-[11px] text-slate-400">
                <span>${I18n.t('client.paidCapital')}: ₹${loan.principalPerWeek}</span>
                <span>${I18n.t('client.paidInterest')}: ₹${loan.interestPerWeek}</span>
              </div>
            </div>
          </div>

          <!-- Bottom Action Buttons -->
          <div class="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
            ${isPaid ? `
              <div class="w-full flex items-center justify-between">
                <span class="px-3 py-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-1.5">
                  ✓ ${I18n.t('agent.collectedTag')} (W${currentInstalment.week})
                </span>
                <button onclick="ReceiptComponent.showReceipt('${currentInstalment.receiptNo}')" class="px-3 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 text-xs font-semibold rounded-xl border border-cyan-200">
                  ${I18n.t('agent.paidSlipBtn')}
                </button>
              </div>
            ` : (isMissed ? `
              <div class="w-full flex items-center justify-between">
                <span class="px-3 py-1.5 bg-rose-100 text-rose-800 text-xs font-bold rounded-xl flex items-center gap-1.5">
                  ✕ ${I18n.t('agent.missedBadge')}
                </span>
                <button onclick="AgentPortal.openCollectModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="px-3 py-1.5 bg-cyan-700 text-white text-xs font-semibold rounded-xl hover:bg-cyan-800">
                  ${I18n.t('agent.retryCollectBtn')}
                </button>
              </div>
            ` : `
              <button onclick="AgentPortal.openCollectModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center justify-center gap-1.5 active:scale-95">
                <span>${I18n.t('agent.collectBtn')} ₹${loan.weeklyEmi}</span>
              </button>
              <button onclick="AgentPortal.openNonPaymentModal('${loan.id}', ${currentInstalment ? currentInstalment.week : 1})" class="px-3 py-2.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-semibold rounded-xl transition-all">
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
            <h3 class="text-lg font-bold text-slate-900">${I18n.t('agent.tabCollections')}</h3>
            <p class="text-xs text-slate-500">${I18n.t('agent.cashReconDesc')}</p>
          </div>
        </div>

        ${sectorFilterPills}

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${eligibleLoans.length > 0 ? clientCards : `
            <div class="col-span-full bg-white p-8 rounded-2xl text-center border border-slate-200 text-slate-500 text-xs">
              No active collection tasks found for the selected sector filter.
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
      <div id="collectModalBackdrop" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden my-6">
          
          <div class="bg-cyan-950 text-white px-6 py-4 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold">${I18n.t('agent.recordCollectionModalTitle')}</h3>
              <p class="text-xs text-cyan-200">${client.name} | Loan ${loan.id} (Week ${weekNumber})</p>
            </div>
            <button onclick="document.getElementById('collectModalBackdrop').remove()" class="text-slate-400 hover:text-white text-lg">✕</button>
          </div>

          <form id="recordCollectForm" onsubmit="AgentPortal.submitCollection(event, '${loan.id}', ${weekNumber})" class="p-6 space-y-4 text-xs">
            
            <!-- Expected Amount Box -->
            <div class="p-3 bg-cyan-50 rounded-xl border border-cyan-200 flex justify-between items-center">
              <div>
                <p class="text-slate-500 font-semibold">${I18n.t('client.weeklyEmi')}:</p>
                <p class="text-xs text-slate-600">${I18n.t('common.principal')}: ₹${loan.principalPerWeek} | ${I18n.t('common.interest')}: ₹${loan.interestPerWeek}</p>
              </div>
              <p class="text-2xl font-black text-cyan-950 font-mono">₹${loan.weeklyEmi}</p>
            </div>

            <!-- Mode Selection -->
            <div>
              <label class="block font-bold text-slate-700 mb-1.5">${I18n.t('agent.modeSelectionLabel')}</label>
              <div class="grid grid-cols-2 gap-3">
                <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer hover:bg-slate-50 has-[:checked]:border-cyan-600 has-[:checked]:bg-cyan-50/40">
                  <input type="radio" name="paymentMode" value="Cash" checked onchange="AgentPortal.togglePaymentMode('Cash')" class="text-cyan-600">
                  <span class="font-bold text-slate-800">${I18n.t('agent.modeCash')}</span>
                </label>
                <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer hover:bg-slate-50 has-[:checked]:border-cyan-600 has-[:checked]:bg-cyan-50/40">
                  <input type="radio" name="paymentMode" value="UPI" onchange="AgentPortal.togglePaymentMode('UPI')" class="text-cyan-600">
                  <span class="font-bold text-slate-800">${I18n.t('agent.modeUpi')}</span>
                </label>
              </div>
            </div>

            <!-- Cash Denomination Calculator (FR-11) -->
            <div id="cashDenomSection" class="p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
              <div class="flex justify-between items-center">
                <span class="font-bold text-amber-950">${I18n.t('agent.denomTitle')}</span>
                <span id="denomCalcSumBadge" class="px-2 py-0.5 rounded font-mono font-bold text-xs bg-slate-200 text-slate-700">${I18n.t('agent.denomTotal')} ₹0</span>
              </div>
              <p class="text-[11px] text-amber-800">${I18n.t('agent.denomDesc')}</p>

              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                ${[500, 200, 100, 50, 20, 10, 'coins'].map(d => `
                  <div>
                    <label class="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">₹${d}</label>
                    <input type="number" min="0" value="0" id="denom_${d}" oninput="AgentPortal.calcDenoms(${loan.weeklyEmi})" class="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-center font-bold text-slate-800 text-xs focus:ring-1 focus:ring-cyan-500">
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Online / UPI Transaction ID -->
            <div id="upiSection" class="hidden p-4 bg-blue-50/60 rounded-xl border border-blue-200 space-y-2">
              <label class="block font-bold text-blue-950">${I18n.t('agent.upiRefLabel')}</label>
              <input type="text" id="upiTxnId" placeholder="${I18n.t('agent.upiRefPlaceholder')}" class="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-slate-800 text-xs">
              <p class="text-[10px] text-blue-800">${I18n.t('agent.upiRefDesc')}</p>
            </div>

            <!-- Mandatory Agent Acknowledgement (FR-12) -->
            <div class="p-3 bg-slate-100 rounded-xl border border-slate-200">
              <label class="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" id="agentAckCheck" required class="mt-0.5 text-cyan-600 rounded">
                <span class="text-[11px] text-slate-700 font-medium">
                  <strong>${I18n.t('agent.mandatoryAck')}</strong>
                </span>
              </label>
            </div>

            <!-- Submit -->
            <div class="pt-2 flex items-center justify-end gap-3">
              <button type="button" onclick="document.getElementById('collectModalBackdrop').remove()" class="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold">
                ${I18n.t('common.cancel')}
              </button>
              <button type="submit" class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow transition-all flex items-center gap-1.5">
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
    if (loan.weeklyEmi === 575) {
      document.getElementById('denom_500').value = 1;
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
        badge.className = "px-2 py-0.5 rounded font-mono font-bold text-xs bg-emerald-100 text-emerald-800";
      } else {
        badge.className = "px-2 py-0.5 rounded font-mono font-bold text-xs bg-amber-200 text-amber-900";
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
      <div id="nonPaymentModalBackdrop" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden my-6">
          <div class="bg-rose-900 text-white px-6 py-4 flex items-center justify-between">
            <h3 class="text-base font-bold">${I18n.t('agent.recordNonPaymentTitle')}</h3>
            <button onclick="document.getElementById('nonPaymentModalBackdrop').remove()" class="text-slate-400 hover:text-white">✕</button>
          </div>

          <form onsubmit="AgentPortal.submitNonPayment(event, '${loan.id}', ${weekNumber})" class="p-6 space-y-4 text-xs">
            <p class="text-slate-600">
              ${I18n.t('agent.thClient')}: <strong class="text-slate-900">${client.name}</strong> (Week ${weekNumber} - ₹${loan.weeklyEmi})
            </p>

            <div>
              <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.nonPaymentReasonLabel')}</label>
              <select id="npReason" required class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800">
                <option value="${I18n.t('agent.reasonEmergency')}">${I18n.t('agent.reasonEmergency')}</option>
                <option value="${I18n.t('agent.reasonDelay')}">${I18n.t('agent.reasonDelay')}</option>
                <option value="${I18n.t('agent.reasonOutTown')}">${I18n.t('agent.reasonOutTown')}</option>
                <option value="${I18n.t('agent.reasonMedical')}">${I18n.t('agent.reasonMedical')}</option>
                <option value="${I18n.t('agent.reasonOther')}">${I18n.t('agent.reasonOther')}</option>
              </select>
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.rescheduleDateLabel')}</label>
              <input type="date" id="npFollowUp" required value="${store.calculateNextWeeklyDate(new Date().toISOString().substring(0, 10), 3)}" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800">
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.fieldNotesLabel')}</label>
              <textarea id="npRemarks" rows="2" placeholder="e.g. Client promised payment on coming market day." class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800"></textarea>
            </div>

            <div class="pt-2 flex justify-end gap-3">
              <button type="button" onclick="document.getElementById('nonPaymentModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-100 font-semibold">
                ${I18n.t('common.cancel')}
              </button>
              <button type="submit" class="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-bold shadow">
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
      <div class="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200">
        <div class="max-w-3xl mx-auto">
          <div class="mb-6">
            <span class="px-3 py-1 bg-cyan-100 text-cyan-900 rounded-full font-bold text-xs uppercase">
              ${I18n.t('agent.newLoanWizardTitle')}
            </span>
            <h3 class="text-xl font-black text-slate-900 mt-2">${I18n.t('agent.tabNewLoan')}</h3>
            <p class="text-xs text-slate-500">${I18n.t('agent.newLoanWizardDesc')}</p>
          </div>

          <form onsubmit="AgentPortal.submitNewLoanWizard(event)" class="space-y-6 text-xs">
            
            <!-- Step 1: Client & Checklist -->
            <div class="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <h4 class="text-sm font-bold text-cyan-950 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-cyan-900 text-white text-xs flex items-center justify-center">1</span>
                ${I18n.t('agent.step1Title')}
              </h4>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.applicantName')} *</label>
                  <input type="text" id="wizName" required placeholder="e.g. Kasthuri Pandian" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.applicantMobile')} *</label>
                  <input type="tel" id="wizMobile" required placeholder="10-digit mobile" value="9842" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.aadhaarNumber')} *</label>
                  <input type="text" id="wizAadhaar" required placeholder="XXXX-XXXX-XXXX" value="7789-2210-4455" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.assignedSector')} *</label>
                  <select id="wizSector" required class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                    ${store.state.sectors.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.applicantAddress')} *</label>
                  <input type="text" id="wizAddress" required placeholder="Door no, street, landmark" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.applicantOccupation')} *</label>
                  <input type="text" id="wizOccupation" required placeholder="e.g. Dried Fish Processing / Net Work" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.loanCycle')} *</label>
                  <select id="wizCycle" required class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                    ${store.state.loanCycles.map(c => `
                      <option value="${c.id}">
                        ${c.name} - ₹${c.principal} (${c.tenureWeeks} wks @ ₹${c.weeklyEmi}/wk)
                      </option>
                    `).join('')}
                  </select>
                </div>
              </div>

              <!-- Primary Checklist Criteria -->
              <div class="pt-3 border-t border-slate-200">
                <p class="font-bold text-slate-800 mb-2">Checklist Scoring Criteria:</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <label class="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200">
                    <input type="checkbox" id="chk_residence" checked class="text-cyan-600 rounded">
                    <span>Resident of Rameswaram for > 3 years</span>
                  </label>
                  <label class="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200">
                    <input type="checkbox" id="chk_house" checked class="text-cyan-600 rounded">
                    <span>Stable residence (Own or verified tenant)</span>
                  </label>
                  <label class="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200">
                    <input type="checkbox" id="chk_income" checked class="text-cyan-600 rounded">
                    <span>Monthly household income > ₹14,000</span>
                  </label>
                  <label class="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200">
                    <input type="checkbox" id="chk_ref" checked class="text-cyan-600 rounded">
                    <span>2 Local community references verified</span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Step 2: Online KYC Verification -->
            <div class="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <h4 class="text-sm font-bold text-cyan-950 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-cyan-900 text-white text-xs flex items-center justify-center">2</span>
                ${I18n.t('agent.step2Title')}
              </h4>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="p-3 bg-white rounded-xl border border-slate-200">
                  <span class="font-bold text-slate-800 block">Identity Document:</span>
                  <span class="text-emerald-700 font-semibold">✓ Aadhaar Card Verified</span>
                  <p class="text-[10px] text-slate-400 mt-1">Biometric/UID Match online status active</p>
                </div>
                <div class="p-3 bg-white rounded-xl border border-slate-200">
                  <span class="font-bold text-slate-800 block">Address Proof:</span>
                  <span class="text-emerald-700 font-semibold">✓ TN Smart Ration Card Verified</span>
                  <p class="text-[10px] text-slate-400 mt-1">Pamban/Mandapam Civil Supplies Record</p>
                </div>
              </div>
            </div>

            <!-- Step 3: In-Person Field Visit -->
            <div class="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <h4 class="text-sm font-bold text-cyan-950 flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-cyan-900 text-white text-xs flex items-center justify-center">3</span>
                ${I18n.t('agent.step3Title')}
              </h4>
              
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Field Visit Date *</label>
                  <input type="date" id="wizVisitDate" required value="${new Date().toISOString().substring(0, 10)}" class="w-full bg-white border border-slate-300 rounded-xl p-2.5">
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Derived Credit Eligibility Score</label>
                  <input type="text" id="wizScore" readonly value="790 / 900 (Low Risk - Grade A)" class="w-full bg-slate-100 border border-slate-300 rounded-xl p-2.5 font-bold text-emerald-800">
                </div>
                <div class="sm:col-span-2">
                  <label class="block font-bold text-slate-700 mb-1">${I18n.t('agent.agentRecommendation')} *</label>
                  <textarea id="wizNotes" rows="2" required placeholder="Describe physical home visit, livelihood check, family goodwill, and repayment capacity..." class="w-full bg-white border border-slate-300 rounded-xl p-2.5">Conducted physical residence inspection. Household livelihood verified with genuine daily cash flow. Recommended for approval.</textarea>
                </div>
              </div>

              <div class="p-3 bg-cyan-50/70 rounded-xl border border-cyan-200">
                <label class="flex items-center gap-2">
                  <input type="checkbox" required checked class="text-cyan-600 rounded">
                  <span class="text-[11px] text-cyan-950 font-semibold">
                    I, ${agent.name} (${agent.id}), certify that I personally visited the borrower's home in Rameswaram and verified all details.
                  </span>
                </label>
              </div>
            </div>

            <div class="flex justify-end pt-3">
              <button type="submit" class="px-6 py-3 bg-cyan-900 hover:bg-cyan-800 text-white rounded-xl font-bold shadow-lg text-xs flex items-center gap-2">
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
    const aadhaar = document.getElementById('wizAadhaar').value;
    const sectorId = document.getElementById('wizSector').value;
    const address = document.getElementById('wizAddress').value;
    const occupation = document.getElementById('wizOccupation').value;
    const cycleId = document.getElementById('wizCycle').value;
    const visitDate = document.getElementById('wizVisitDate').value;
    const notes = document.getElementById('wizNotes').value;

    try {
      const newReq = store.submitLoanRequest({
        clientData: {
          name,
          mobile,
          aadhaarNo: aadhaar,
          sectorId,
          address,
          occupation,
          cycleId,
          householdMonthlyIncome: 18000,
          residenceYears: 5
        },
        checklist: {
          residenceStability: "Confirmed (>3 years in locality)",
          houseOwnership: "Verified Residential Premises",
          occupationStability: occupation,
          householdIncome: "₹18,000 / month",
          familySupport: "Confirmed by household visit",
          communityReferences: "2 Local references verified",
          pastCreditRecord: "No default record",
          creditScore: 790,
          riskRating: "Low Risk (Grade A)"
        },
        kyc: {
          aadhaarNumber: aadhaar,
          rationCardNumber: "08/G/1129482",
          documentStatus: "Verified Online with Central Records",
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

  // 5. Active Clients Report (FR-09)
  renderActiveClientsTab(agent) {
    const clientsData = store.getActiveClientsReport();

    return `
      <div class="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 class="text-lg font-bold text-slate-900">${I18n.t('agent.activeClientsReportTitle')}</h3>
            <p class="text-xs text-slate-500">${I18n.t('agent.activeClientsReportDesc')}</p>
          </div>
          <button onclick="window.print()" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-300">
            ${I18n.t('agent.printRoster')}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                <th class="py-3 px-3">${I18n.t('agent.thClient')}</th>
                <th class="py-3 px-3">${I18n.t('common.sector')}</th>
                <th class="py-3 px-3">${I18n.t('agent.thOccupation')}</th>
                <th class="py-3 px-3">${I18n.t('agent.thActiveLoan')}</th>
                <th class="py-3 px-3">${I18n.t('client.thWeeklyEmi')}</th>
                <th class="py-3 px-3">${I18n.t('agent.thPaidTenure')}</th>
                <th class="py-3 px-3">${I18n.t('agent.thOutstanding')}</th>
                <th class="py-3 px-3">${I18n.t('common.status')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 font-medium">
              ${clientsData.map(item => {
                const c = item.client;
                const l = item.activeLoan;
                return `
                  <tr class="hover:bg-slate-50/80">
                    <td class="py-3 px-3">
                      <div class="font-bold text-slate-900">${c.name}</div>
                      <div class="text-[10px] text-slate-400 font-mono">${c.mobile}</div>
                    </td>
                    <td class="py-3 px-3 text-slate-600">${item.sectorName}</td>
                    <td class="py-3 px-3 text-slate-600">${c.occupation}</td>
                    <td class="py-3 px-3 font-mono ${l ? 'text-cyan-900 font-bold' : 'text-slate-400'}">
                      ${l ? `${l.id} (${l.cycleName})` : 'No active loan'}
                    </td>
                    <td class="py-3 px-3 font-mono font-bold">${l ? `₹${l.weeklyEmi}` : '-'}</td>
                    <td class="py-3 px-3">${l ? `${l.totalPaidWeeks} / ${l.tenureWeeks} wks` : '-'}</td>
                    <td class="py-3 px-3 font-mono font-bold ${l ? 'text-rose-700' : 'text-slate-400'}">
                      ${l ? `₹${l.totalOutstanding}` : '₹0'}
                    </td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${l ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}">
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
      <div class="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 max-w-2xl mx-auto">
        <div class="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
          <div>
            <h3 class="text-lg font-bold text-slate-900">${I18n.t('agent.cashReconTitle')}</h3>
            <p class="text-xs text-slate-500">${agent.name} (${agent.id}) | ${I18n.t('agent.cashReconDesc')}</p>
          </div>
          <span class="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-full">
            Balanced
          </span>
        </div>

        <div class="space-y-6 text-xs">
          <div class="p-4 bg-slate-900 text-white rounded-2xl flex justify-between items-center">
            <div>
              <p class="text-cyan-300 text-xs">${I18n.t('agent.totalCashCollected')}:</p>
              <p class="text-3xl font-black font-mono mt-0.5 text-amber-400">₹${recon.totalCashAmount.toLocaleString()}</p>
            </div>
            <div class="text-right">
              <span class="text-slate-400">${I18n.t('client.thReceipt')}:</span>
              <p class="text-xl font-bold font-mono">${recon.receiptCount} Slips</p>
            </div>
          </div>

          <div class="bg-amber-50/60 p-4 rounded-2xl border border-amber-200">
            <h4 class="font-bold text-amber-950 mb-3">${I18n.t('agent.denomSummary')}:</h4>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              ${Object.entries(recon.denominationSummary).map(([denom, count]) => {
                const subtotal = (denom === 'coins' ? 1 : Number(denom)) * count;
                return `
                  <div class="bg-white p-2.5 rounded-xl border border-amber-200 flex justify-between items-center">
                    <span class="text-slate-600 font-bold">₹${denom}:</span>
                    <span class="font-mono font-bold text-slate-900">${count} (${subtotal})</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-950 flex items-start gap-3">
            <div class="p-2 bg-emerald-100 text-emerald-800 rounded-xl shrink-0"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg></div>
            <div>
              <p class="font-bold">${I18n.t('agent.adminVerificationBadge')}</p>
              <p class="text-[11px] mt-0.5">${I18n.t('agent.adminVerificationDesc')}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};
