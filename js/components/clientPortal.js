// Dream Finance System - Client Portal Component

const ClientPortal = {
  currentClientId: 'CLI-101', // Default Meenakshi Sundaram
  activeSubTab: 'active', // 'active' | 'closed'

  setClient(clientId) {
    this.currentClientId = clientId;
    this.render();
  },

  setSubTab(tab) {
    this.activeSubTab = tab;
    this.render();
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    const client = store.state.clients.find(c => c.id === this.currentClientId) || store.state.clients[0];
    const activeLoan = store.state.loans.find(l => l.id === client.activeLoanId && l.status === 'Active');
    const closedLoans = store.state.loans.filter(l => l.clientId === client.id && l.status === 'Closed');
    const sector = store.state.sectors.find(s => s.id === client.sectorId) || { name: 'Pamban' };

    // Advance Reminder calculations
    const advanceNoticeHtml = activeLoan ? `
      <div class="mb-6 p-4 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-l-4 border-amber-500 rounded-r-xl flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <span class="p-2 bg-amber-100 text-amber-800 rounded-xl flex items-center justify-center shrink-0"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg></span>
          <div>
            <h4 class="text-sm font-bold text-amber-950 flex items-center gap-2">
              ${I18n.t('client.advanceReminderTitle')}
              <span class="px-2 py-0.5 text-[10px] bg-amber-200 text-amber-900 rounded-full font-bold uppercase">${I18n.t('client.dueSoon')}</span>
            </h4>
            <p class="text-xs text-amber-900 mt-1">
              ${I18n.t('client.advanceReminderDesc', { emi: activeLoan.weeklyEmi, date: activeLoan.nextCollectionDate, agent: activeLoan.agentName, sector: sector.name })}
            </p>
          </div>
        </div>
        <button onclick="ClientPortal.sendReminderDemo('${client.id}')" class="shrink-0 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center gap-1.5">
          <span>${I18n.t('client.previewNotice')}</span>
        </button>
      </div>
    ` : '';

    // Sub-Navigation: Active Loan vs Previously Closed Loans
    const subNavHtml = `
      <div class="flex items-center gap-2 mb-6 border-b border-slate-200 pb-3">
        <button onclick="ClientPortal.setSubTab('active')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeSubTab === 'active' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('client.tabActive')}</span>
          ${activeLoan ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500 text-white">${I18n.t('common.active')}</span>` : ''}
        </button>

        <button onclick="ClientPortal.setSubTab('closed')" class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${this.activeSubTab === 'closed' ? 'bg-cyan-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}">
          <span>${I18n.t('client.tabClosed')}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] ${closedLoans.length > 0 ? (this.activeSubTab === 'closed' ? 'bg-white text-cyan-950' : 'bg-emerald-100 text-emerald-800 font-bold') : 'bg-slate-200 text-slate-600'}">
            ${closedLoans.length} ${I18n.t('client.settledCount')}
          </span>
        </button>
      </div>
    `;

    // Active Loan Dashboard Card
    let loanDashboardHtml = '';
    if (activeLoan) {
      const completionPct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
      loanDashboardHtml = `
        <!-- Main Loan Card -->
        <div class="bg-gradient-to-br from-cyan-950 via-slate-900 to-cyan-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden mb-8 border border-cyan-800/40">
          <div class="absolute -right-10 -bottom-10 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-400/20 text-cyan-300 text-xs font-bold rounded-full border border-cyan-400/30 uppercase tracking-wider">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                ${I18n.t('client.activeOverview')}
              </span>
              <h2 class="text-2xl md:text-3xl font-extrabold text-white mt-2 tracking-tight">${activeLoan.cycleName}</h2>
              <p class="text-xs text-cyan-200/80 font-mono mt-0.5">Loan ID: ${activeLoan.id} | ${I18n.t('client.disbursedOn')}: ${activeLoan.disbursedDate}</p>
            </div>

            <div class="text-right bg-white/5 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10">
              <p class="text-xs text-cyan-200 uppercase font-semibold tracking-wider">${I18n.t('client.weeklyEmi')}</p>
              <p class="text-3xl font-black text-amber-400 font-mono">₹${activeLoan.weeklyEmi}</p>
              <p class="text-[11px] text-cyan-300 mt-0.5">${I18n.t('client.thDueDate')}: ${activeLoan.nextCollectionDate}</p>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="space-y-2 mb-6">
            <div class="flex justify-between text-xs font-medium">
              <span class="text-cyan-200">${I18n.t('client.thPaidTenure')}: <strong class="text-white">${activeLoan.totalPaidWeeks} / ${activeLoan.tenureWeeks} ${I18n.t('client.weeks')}</strong></span>
              <span class="text-emerald-400 font-bold">${completionPct}%</span>
            </div>
            <div class="w-full h-3 bg-slate-800/80 rounded-full overflow-hidden p-0.5 border border-cyan-800/50">
              <div class="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-700 shadow-sm" style="width: ${completionPct}%"></div>
            </div>
          </div>

          <!-- Exact Outstanding Splits (FR-21, FR-22, FR-24) -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-cyan-800/60">
            <div class="bg-cyan-900/40 p-4 rounded-2xl border border-cyan-700/30">
              <p class="text-[11px] text-cyan-300 uppercase tracking-wider font-semibold">${I18n.t('client.outstandingPrincipal')}</p>
              <p class="text-xl md:text-2xl font-black text-white font-mono mt-1">₹${activeLoan.outstandingPrincipal}</p>
              <p class="text-[10px] text-cyan-300/70 mt-0.5">${I18n.t('client.paidCapital')}: ₹${activeLoan.principal - activeLoan.outstandingPrincipal}</p>
            </div>

            <div class="bg-cyan-900/40 p-4 rounded-2xl border border-cyan-700/30">
              <p class="text-[11px] text-cyan-300 uppercase tracking-wider font-semibold">${I18n.t('client.outstandingInterest')}</p>
              <p class="text-xl md:text-2xl font-black text-amber-300 font-mono mt-1">₹${activeLoan.outstandingInterest}</p>
              <p class="text-[10px] text-cyan-300/70 mt-0.5">${I18n.t('client.paidInterest')}: ₹${activeLoan.interest - activeLoan.outstandingInterest}</p>
            </div>

            <div class="bg-emerald-950/40 p-4 rounded-2xl border border-emerald-600/30">
              <p class="text-[11px] text-emerald-300 uppercase tracking-wider font-semibold">${I18n.t('client.totalRemaining')}</p>
              <p class="text-xl md:text-2xl font-black text-emerald-300 font-mono mt-1">₹${activeLoan.totalOutstanding}</p>
              <p class="text-[10px] text-emerald-200/70 mt-0.5">${I18n.t('admin.totalCollectionsToDate')}: ₹${activeLoan.totalPaidAmount}</p>
            </div>
          </div>

          <!-- Agent Info Pill -->
          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-cyan-200/90 bg-white/5 py-2.5 px-4 rounded-xl border border-white/5">
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-cyan-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
              <span>${I18n.t('client.assignedAgent')}: <strong class="text-white">${activeLoan.agentName}</strong> (${activeLoan.agentId})</span>
            </div>
            <div class="flex items-center gap-2">
              <span>${I18n.t('common.sector')}: <strong class="text-white">${sector.name}</strong></span>
            </div>
          </div>
        </div>

        <!-- Weekly EMI Schedule Section -->
        <div class="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 mb-8">
          <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h3 class="text-lg font-bold text-slate-900">${I18n.t('client.scheduleTitle')}</h3>
              <p class="text-xs text-slate-500">${I18n.t('client.scheduleSubtitle')}</p>
            </div>
            <div class="flex items-center gap-2 text-xs">
              <span class="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md font-semibold">● ${I18n.t('client.paidWeeks')}: ${activeLoan.totalPaidWeeks}</span>
              <span class="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md font-semibold">● ${I18n.t('client.remainingWeeks')}: ${activeLoan.tenureWeeks - activeLoan.totalPaidWeeks}</span>
            </div>
          </div>

          <!-- Schedule Table -->
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <th class="py-3 px-3">${I18n.t('client.thInstalment')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thDueDate')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thWeeklyEmi')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thPrincipal')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thInterest')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thStatus')}</th>
                  <th class="py-3 px-3">${I18n.t('client.thPaymentInfo')}</th>
                  <th class="py-3 px-3 text-right">${I18n.t('client.thReceipt')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                ${activeLoan.schedule.map(inst => {
                  let statusBadge = '';
                  let actionBtn = '';

                  if (inst.status === 'Paid') {
                    statusBadge = `<span class="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">✓ ${I18n.t('client.statusPaid')}</span>`;
                    actionBtn = `
                      <button onclick="ReceiptComponent.showReceipt('${inst.receiptNo}')" class="px-2.5 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 rounded-lg text-xs font-semibold transition-colors border border-cyan-200 flex items-center gap-1 ml-auto">
                        <span>${I18n.t('client.slipBtn')}</span>
                      </button>
                    `;
                  } else if (inst.status === 'Due Today') {
                    statusBadge = `<span class="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full font-bold text-[10px] animate-pulse">● ${I18n.t('client.statusDueToday')}</span>`;
                    actionBtn = `<span class="text-slate-400 text-[11px]">${I18n.t('client.awaitingAgent')}</span>`;
                  } else if (inst.status === 'Missed') {
                    statusBadge = `<span class="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-full font-bold text-[10px]">✕ ${I18n.t('client.statusMissed')}</span>`;
                    actionBtn = `<span class="text-rose-600 text-[11px] font-medium">${I18n.t('agent.missedBadge')}</span>`;
                  } else {
                    statusBadge = `<span class="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-semibold text-[10px]">${I18n.t('client.statusUpcoming')}</span>`;
                    actionBtn = `<span class="text-slate-300 text-[11px]">-</span>`;
                  }

                  return `
                    <tr class="hover:bg-slate-50/80 transition-colors">
                      <td class="py-3 px-3 font-bold text-slate-800">W${inst.week}</td>
                      <td class="py-3 px-3 text-slate-600 font-mono">${inst.dueDate}</td>
                      <td class="py-3 px-3 font-bold text-slate-900 font-mono">₹${inst.emi}</td>
                      <td class="py-3 px-3 text-slate-600 font-mono">₹${inst.principal}</td>
                      <td class="py-3 px-3 text-slate-600 font-mono">₹${inst.interest}</td>
                      <td class="py-3 px-3">${statusBadge}</td>
                      <td class="py-3 px-3 text-[11px] text-slate-500">
                        ${inst.status === 'Paid' ? `
                          <div class="font-mono text-[10px] text-slate-700">${inst.mode} (${inst.refId})</div>
                          <div class="text-[10px] text-slate-400">${inst.paidDate}</div>
                        ` : (inst.status === 'Missed' ? `
                          <span class="text-rose-600">${inst.missedReason || 'Delayed'}</span>
                        ` : `Pending`)}
                      </td>
                      <td class="py-3 px-3 text-right">
                        ${actionBtn}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      loanDashboardHtml = `
        <div class="bg-white rounded-3xl p-8 text-center border border-slate-200 mb-8 shadow-sm">
          <div class="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3"><svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg></div>
          <h3 class="text-lg font-bold text-slate-800">${I18n.t('client.noActiveLoan')}</h3>
          <p class="text-xs text-slate-500 max-w-md mx-auto mt-1">
            ${I18n.t('client.noActiveLoanDesc')}
          </p>
        </div>
      `;
    }

    // Comprehensive Closed Loans Section (FR-04, FR-R5)
    const closedLoansHtml = `
      <div class="space-y-6">
        
        <!-- Summary Banner for Closed Loans -->
        <div class="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-emerald-800/40">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 text-xs font-bold rounded-full border border-emerald-400/30 uppercase tracking-wider">
                ✓ ${I18n.t('client.closedBannerTag')}
              </span>
              <h3 class="text-2xl font-black text-white mt-2">${I18n.t('client.closedBannerTitle')}</h3>
              <p class="text-xs text-emerald-200/80 mt-1 max-w-xl">
                ${I18n.t('client.closedBannerDesc')}
              </p>
            </div>

            <div class="flex items-center gap-3">
              <div class="bg-white/10 px-5 py-3 rounded-2xl border border-white/10 text-center">
                <span class="text-[10px] text-emerald-300 uppercase font-semibold">${I18n.t('client.settledAccounts')}</span>
                <p class="text-2xl font-black text-white font-mono">${closedLoans.length} Loans</p>
              </div>
              <div class="bg-white/10 px-5 py-3 rounded-2xl border border-white/10 text-center">
                <span class="text-[10px] text-emerald-300 uppercase font-semibold">${I18n.t('client.repaidCapital')}</span>
                <p class="text-2xl font-black text-amber-300 font-mono">₹${closedLoans.reduce((sum, l) => sum + l.principal, 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- List of Closed Loans -->
        ${closedLoans.length > 0 ? `
          <div class="space-y-4">
            ${closedLoans.map(cl => `
              <div class="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 hover:border-emerald-400 transition-all">
                <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-xl font-bold border border-emerald-200">
                      ✓
                    </div>
                    <div>
                      <div class="flex items-center gap-2">
                        <h4 class="text-base font-bold text-slate-900">${cl.cycleName}</h4>
                        <span class="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full uppercase">
                          ${I18n.t('client.closedBannerTag')}
                        </span>
                      </div>
                      <p class="text-xs text-slate-500 font-mono mt-0.5">
                        Loan ID: <strong class="text-slate-800">${cl.id}</strong> | ${I18n.t('client.disbursedOn')}: ${cl.disbursedDate} | Closed: <strong class="text-emerald-800">${cl.closureDate || 'Settled'}</strong>
                      </p>
                    </div>
                  </div>

                  <div class="text-right">
                    <span class="text-[10px] text-slate-400 uppercase font-semibold">${I18n.t('receipt.nocCertNo')}</span>
                    <p class="text-xs font-mono font-bold text-slate-800">${cl.closureCertificateNo || 'DFC-CLS-2026-0019'}</p>
                    <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      ${I18n.t('client.zeroOutstanding')}
                    </span>
                  </div>
                </div>

                <!-- Financial Particulars Grid -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
                  <div>
                    <span class="text-slate-400 text-[11px]">${I18n.t('client.totalPrincipalRepaid')}</span>
                    <p class="text-base font-bold text-slate-900 font-mono mt-0.5">₹${cl.principal.toLocaleString()}</p>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px]">${I18n.t('client.totalInterestPaid')}</span>
                    <p class="text-base font-bold text-amber-700 font-mono mt-0.5">₹${cl.interest.toLocaleString()}</p>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px]">${I18n.t('client.totalSettledAmount')}</span>
                    <p class="text-base font-bold text-emerald-800 font-mono mt-0.5">₹${cl.totalRepayable.toLocaleString()}</p>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[11px]">${I18n.t('client.tenureCompleted')}</span>
                    <p class="text-base font-bold text-cyan-900 font-mono mt-0.5">${cl.tenureWeeks} / ${cl.tenureWeeks} ${I18n.t('client.weeks')}</p>
                  </div>
                </div>

                ${cl.settlementRemarks ? `
                  <p class="text-xs text-slate-600 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 mb-4 flex items-center gap-2">
                    <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <span>${cl.settlementRemarks}</span>
                  </p>
                ` : ''}

                <!-- Actions -->
                <div class="pt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div class="text-slate-500 text-[11px]">
                    ${I18n.t('client.assignedAgent')}: <strong>${cl.agentName}</strong> (${cl.agentId}) | ${I18n.t('common.sector')}: <strong>${cl.sectorId}</strong>
                  </div>

                  <div class="flex items-center gap-2">
                    <button onclick="ClientPortal.showClosedLoanLedger('${cl.id}')" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors">
                      <span>${I18n.t('client.viewLedger')} (${cl.tenureWeeks} ${I18n.t('client.weeks')})</span>
                    </button>
                    <button onclick="ReceiptComponent.renderClosureModalForLoan('${cl.id}')" class="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow transition-colors flex items-center gap-1.5">
                      <span>${I18n.t('client.viewNoc')}</span>
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-500 text-xs">
            <div class="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-2"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg></div>
            <p class="font-bold text-slate-700 text-sm">${I18n.t('client.noClosedLoans')}</p>
            <p class="mt-1 max-w-sm mx-auto">
              ${I18n.t('client.noClosedLoansDesc')}
            </p>
          </div>
        `}

      </div>
    `;

    container.innerHTML = `
      <div class="max-w-6xl mx-auto space-y-6">
        
        <!-- Header Selector (Test Different Clients) -->
        <div class="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-cyan-100 text-cyan-800 flex items-center justify-center font-bold text-sm shrink-0">${client.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <div>
              <h2 class="text-base font-bold text-slate-900">${client.name}</h2>
              <p class="text-xs text-slate-500">${I18n.t('client.aadhaar')}: ${client.aadhaarNo} | ${I18n.t('common.sector')}: <strong class="text-slate-700">${sector.name}</strong></p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs text-slate-400 font-medium">${I18n.t('client.selectBorrower')}</label>
            <select onchange="ClientPortal.setClient(this.value)" class="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-xl px-3 py-2 font-medium focus:ring-2 focus:ring-cyan-500 outline-none">
              ${store.state.clients.map(c => `
                <option value="${c.id}" ${c.id === client.id ? 'selected' : ''}>
                  ${c.name} (${c.id}) - ${c.occupation}
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        ${subNavHtml}

        ${this.activeSubTab === 'active' ? `
          ${advanceNoticeHtml}
          ${loanDashboardHtml}
        ` : closedLoansHtml}

      </div>
    `;
  },

  // View full repayment ledger for a previously closed loan
  showClosedLoanLedger(loanId) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return alert("Loan not found");

    const modalHtml = `
      <div id="closedLedgerModalBackdrop" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden my-8">
          
          <div class="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-base font-bold">${I18n.t('client.ledgerModalTitle')}</h3>
                <span class="px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-full uppercase">${I18n.t('client.closedBannerTag')}</span>
              </div>
              <p class="text-xs text-slate-300 font-mono mt-0.5">${loan.id} - ${loan.cycleName} | ${loan.clientName}</p>
            </div>
            <button onclick="document.getElementById('closedLedgerModalBackdrop').remove()" class="text-slate-400 hover:text-white text-lg">✕</button>
          </div>

          <div class="p-6 overflow-y-auto max-h-[70vh] text-xs">
            <div class="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 mb-5">
              <div>
                <span class="text-slate-500 font-medium">${I18n.t('client.paidCapital')}:</span>
                <p class="text-lg font-black text-slate-900 font-mono">₹${loan.principal.toLocaleString()}</p>
              </div>
              <div>
                <span class="text-slate-500 font-medium">${I18n.t('client.paidInterest')}:</span>
                <p class="text-lg font-black text-amber-700 font-mono">₹${loan.interest.toLocaleString()}</p>
              </div>
              <div>
                <span class="text-slate-500 font-medium">${I18n.t('client.totalSettledAmount')}:</span>
                <p class="text-lg font-black text-emerald-800 font-mono">₹${loan.totalRepayable.toLocaleString()}</p>
              </div>
            </div>

            <table class="w-full text-left text-xs">
              <thead>
                <tr class="bg-slate-100 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <th class="py-2.5 px-3">#</th>
                  <th class="py-2.5 px-3">${I18n.t('client.thDueDate')}</th>
                  <th class="py-2.5 px-3">${I18n.t('client.thWeeklyEmi')}</th>
                  <th class="py-2.5 px-3">${I18n.t('client.thPrincipal')}</th>
                  <th class="py-2.5 px-3">${I18n.t('client.thInterest')}</th>
                  <th class="py-2.5 px-3">${I18n.t('client.thPaymentInfo')}</th>
                  <th class="py-2.5 px-3">${I18n.t('common.status')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                ${loan.schedule.map(inst => `
                  <tr class="hover:bg-slate-50">
                    <td class="py-2 px-3 font-bold text-slate-800">W${inst.week}</td>
                    <td class="py-2 px-3 text-slate-500 font-mono">${inst.dueDate}</td>
                    <td class="py-2 px-3 font-mono font-bold text-slate-900">₹${inst.emi}</td>
                    <td class="py-2 px-3 font-mono text-slate-600">₹${inst.principal}</td>
                    <td class="py-2 px-3 font-mono text-slate-600">₹${inst.interest}</td>
                    <td class="py-2 px-3 font-mono text-slate-700">${inst.paidDate || 'Paid on time'}</td>
                    <td class="py-2 px-3">
                      <span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                        ✓ ${I18n.t('client.statusPaid')}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
            <button onclick="ReceiptComponent.renderClosureModalForLoan('${loan.id}')" class="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow">
              ${I18n.t('client.viewNoc')}
            </button>
            <button onclick="document.getElementById('closedLedgerModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold">
              ${I18n.t('common.close')}
            </button>
          </div>

        </div>
      </div>
    `;

    const existing = document.getElementById('closedLedgerModalBackdrop');
    if (existing) existing.remove();
    const div = document.createElement('div');
    div.innerHTML = modalHtml;
    document.body.appendChild(div.firstElementChild);
  },

  sendReminderDemo(clientId) {
    const client = store.state.clients.find(c => c.id === clientId);
    const loan = store.state.loans.find(l => l.id === client.activeLoanId);
    if (!client || !loan) return;

    const isTa = I18n.currentLang === 'ta';
    const message = isTa
      ? `வணக்கம் ${client.name}, ட்ரீம் ஃபைனான்ஸ் நினைவூட்டல்: தங்களின் வாராந்திர தவணை ₹${loan.weeklyEmi} செலுத்தும் நாள் ${loan.nextCollectionDate}. தயவுசெய்து வசூல் முகவர் ${loan.agentName} அவர்களிடம் செலுத்த தொகையை தயாராக வைத்திருக்கவும். நன்றி!`
      : `Hello ${client.name}, Dream Finance reminder: Your weekly EMI of ₹${loan.weeklyEmi} is scheduled for collection on ${loan.nextCollectionDate}. Please keep the amount ready for Agent ${loan.agentName}. Thank you!`;

    alert(`[WhatsApp / SMS Reminder Preview]
Sent to: +91 ${client.mobile}

"${message}"`);
  }
};
