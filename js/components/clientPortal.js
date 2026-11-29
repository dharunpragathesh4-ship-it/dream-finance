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
    this.updateHeaderTabs();
    this.render();
  },

  updateHeaderTabs() {
    const activeBtn = document.getElementById('headerTab_active');
    const closedBtn = document.getElementById('headerTab_closed');
    const activeCls = 'text-xs font-bold text-[#202C24] underline underline-offset-4 decoration-2 decoration-[#496B50] transition-colors whitespace-nowrap cursor-pointer';
    const inactiveCls = 'text-xs font-medium text-[#496B50] hover:text-[#202C24] transition-colors whitespace-nowrap cursor-pointer';
    if (activeBtn) activeBtn.className = this.activeSubTab === 'active' ? activeCls : inactiveCls;
    if (closedBtn) closedBtn.className = this.activeSubTab === 'closed' ? activeCls : inactiveCls;
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : dateStr;
  },

  formatLongDate(dateStr) {
    if (!dateStr) return '';
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = parseInt(match[3], 10);
    const month = months[parseInt(match[2], 10) - 1] || match[2];
    return `${day} ${month} ${match[1]}`;
  },

  formatCurrency(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  },

  getDueStatusBadge(dueDateStr) {
    const match = String(dueDateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return { text: 'On track', variant: 'success' };
    const due = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((due - today) / 86400000);
    if (diffDays < 0) {
      const overdueDays = Math.abs(diffDays);
      return {
        text: `Overdue by ${overdueDays} ${overdueDays === 1 ? 'day' : 'days'}`,
        variant: 'danger'
      };
    }
    if (diffDays <= 7) {
      return {
        text: `Due in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`,
        variant: 'warning'
      };
    }
    return { text: 'On track', variant: 'success' };
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    this.updateHeaderTabs();

    const client = store.state.clients.find(c => c.id === this.currentClientId) || store.state.clients[0];
    const activeLoan = store.state.loans.find(l => l.id === client.activeLoanId && l.status === 'Active');
    const closedLoans = store.state.loans.filter(l => l.clientId === client.id && l.status === 'Closed');
    const sector = store.state.sectors.find(s => s.id === client.sectorId) || { name: 'Pamban' };

    // Advance Reminder calculations
    const advanceNoticeHtml = activeLoan ? `
      <div class="mb-6 p-4 bg-white border border-[#B6C9B2] border-l-4 border-l-[#496B50] rounded-r-xl flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <span class="p-2 bg-[#E8EFE5] text-[#202C24] rounded-xl flex items-center justify-center shrink-0"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg></span>
          <div>
            <h4 class="text-sm font-bold text-[#202C24] flex items-center gap-2">
              ${I18n.t('client.advanceReminderTitle')}
            </h4>
            <p class="text-xs text-[#496B50] mt-1">
              ${I18n.t('client.advanceReminderDesc', { emi: activeLoan.weeklyEmi, date: this.formatDate(activeLoan.nextCollectionDate), agent: activeLoan.agentName, sector: sector.name })}
            </p>
          </div>
        </div>
      </div>
    ` : '';

    // Active Loan Dashboard Card
    let loanDashboardHtml = '';
    if (activeLoan) {
      const completionPct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
      const dueStatus = this.getDueStatusBadge(activeLoan.nextCollectionDate);
      const cycleTitle = activeLoan.cycleName.replace(' (Micro-Support)', '');
      const segmentsHtml = Array.from({ length: activeLoan.tenureWeeks }, (_, idx) => {
        const weekNum = idx + 1;
        let segClass = 'loan-card-seg';
        let segLabel = `Week ${weekNum}: Upcoming`;
        if (weekNum <= activeLoan.totalPaidWeeks) {
          segClass += ' loan-card-seg--paid';
          segLabel = `Week ${weekNum}: Paid`;
        } else if (weekNum === activeLoan.totalPaidWeeks + 1) {
          segClass += ` loan-card-seg--due-${dueStatus.variant}`;
          segLabel = `Week ${weekNum}: ${dueStatus.text}`;
        }
        return `<span class="${segClass}" title="${segLabel}"></span>`;
      }).join('');

      loanDashboardHtml = `
        <!-- Main Loan Card -->
        <section class="loan-card" aria-label="Loan details">
          <div class="loan-card-header">
            <div>
              <div class="loan-card-title-row">
                <h2 class="loan-card-title">${cycleTitle}</h2>
                <span class="loan-status-badge loan-status-badge--${dueStatus.variant}">${dueStatus.text}</span>
              </div>
              <p class="loan-card-meta loan-card-nums">Loan ID ${activeLoan.id} · Disbursed ${this.formatLongDate(activeLoan.disbursedDate)}</p>
            </div>

            <div class="loan-card-hero">
              <div class="loan-card-emi">
                <p class="loan-card-emi-label">Amount due</p>
                <p class="loan-card-emi-amount loan-card-nums">${this.formatCurrency(activeLoan.weeklyEmi)}</p>
                <p class="loan-card-emi-due loan-card-nums">Due ${this.formatLongDate(activeLoan.nextCollectionDate)}</p>
              </div>
              <button type="button" onclick="document.getElementById('emiScheduleSection')?.scrollIntoView({ behavior: 'smooth' })" class="loan-card-pay-btn">
                Pay
              </button>
            </div>
          </div>

          <div class="loan-card-timeline">
            <div class="loan-card-progress-row">
              <span class="loan-card-progress-label loan-card-nums">Tenure paid: <strong>${activeLoan.totalPaidWeeks} of ${activeLoan.tenureWeeks} weeks</strong></span>
              <span class="loan-card-progress-pct loan-card-nums">${completionPct}%</span>
            </div>
            <div class="loan-card-segments" role="img" aria-label="EMI timeline: ${activeLoan.totalPaidWeeks} of ${activeLoan.tenureWeeks} weeks paid">
              ${segmentsHtml}
            </div>
          </div>

          <div class="loan-card-stats">
            <div class="loan-card-stat">
              <p class="loan-card-stat-label">Outstanding principal</p>
              <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.outstandingPrincipal)}</p>
              <p class="loan-card-stat-caption loan-card-nums">Principal repaid ${this.formatCurrency(activeLoan.principal - activeLoan.outstandingPrincipal)}</p>
            </div>

            <div class="loan-card-stat">
              <p class="loan-card-stat-label">Outstanding interest</p>
              <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.outstandingInterest)}</p>
              <p class="loan-card-stat-caption loan-card-nums">Interest paid ${this.formatCurrency(activeLoan.interest - activeLoan.outstandingInterest)}</p>
            </div>

            <div class="loan-card-stat loan-card-stat--focus">
              <p class="loan-card-stat-label">Total balance remaining</p>
              <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.totalOutstanding)}</p>
              <p class="loan-card-stat-caption loan-card-nums">Total collected ${this.formatCurrency(activeLoan.totalPaidAmount)}</p>
            </div>
          </div>
        </section>

        <!-- Weekly EMI Schedule Section -->
        <div id="emiScheduleSection" class="bg-white rounded-3xl p-4 md:p-6 shadow-sm border border-[#B6C9B2] mb-8 w-fit max-w-full mx-auto">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('client.scheduleTitle')}</h3>
            </div>
            <div class="flex items-center gap-2 text-xs">
              <span class="inline-flex items-center gap-1 text-[#202C24] bg-[#E8EFE5] px-2.5 py-1 rounded-md font-semibold">● ${I18n.t('client.paidWeeks')}: ${activeLoan.totalPaidWeeks}</span>
              <span class="inline-flex items-center gap-1 text-[#202C24] bg-[#B6C9B2]/40 px-2.5 py-1 rounded-md font-semibold">● ${I18n.t('client.remainingWeeks')}: ${activeLoan.tenureWeeks - activeLoan.totalPaidWeeks}</span>
            </div>
          </div>

          <!-- Schedule Table -->
          <div class="overflow-x-auto">
            <table class="w-auto text-left text-xs">
              <thead>
                <tr class="bg-[#E8EFE5] text-[#202C24] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                  <th class="py-2 px-2">${I18n.t('client.thInstalment')}</th>
                  <th class="py-2 px-2">${I18n.t('client.thDueDate')}</th>
                  <th class="py-2 px-2">${I18n.t('client.thPrincipal')}</th>
                  <th class="py-2 px-2">${I18n.t('client.thInterest')}</th>
                  <th class="py-2 px-2">${I18n.t('client.thWeeklyEmi')}</th>
                  <th class="py-2 px-2">${I18n.t('client.thPaymentInfo')}</th>
                  <th class="py-2 px-2 whitespace-nowrap">${I18n.t('client.thReceipt')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5] font-medium">
                ${activeLoan.schedule.map(inst => {
                  let actionBtn = '';

                  if (inst.status === 'Paid') {
                    actionBtn = `
                      <button onclick="ReceiptComponent.showReceipt('${inst.receiptNo}')" class="px-2 py-0.5 bg-[#E8EFE5] hover:bg-[#B6C9B2]/60 text-[#202C24] rounded-md text-[11px] font-semibold transition-colors border border-[#B6C9B2] inline-flex items-center">
                        <span>${I18n.t('client.slipBtn')}</span>
                      </button>
                    `;
                  } else if (inst.status === 'Due Today') {
                    actionBtn = `<span class="text-[#496B50] text-[11px]">${I18n.t('client.awaitingAgent')}</span>`;
                  } else if (inst.status === 'Missed') {
                    actionBtn = `<span class="text-[#202C24] text-[11px] font-medium">${I18n.t('agent.missedBadge')}</span>`;
                  } else {
                    actionBtn = `<span class="text-[#B6C9B2] text-[11px]">-</span>`;
                  }

                  return `
                    <tr class="hover:bg-[#E8EFE5]/40 transition-colors">
                      <td class="py-2 px-2 font-bold text-[#202C24]">W${inst.week}</td>
                      <td class="py-2 px-2 text-[#496B50] font-mono">${this.formatDate(inst.dueDate)}</td>
                      <td class="py-2 px-2 text-[#496B50] font-mono">₹${inst.principal}</td>
                      <td class="py-2 px-2 text-[#496B50] font-mono">₹${inst.interest}</td>
                      <td class="py-2 px-2 font-bold text-[#202C24] font-mono">₹${inst.emi}</td>
                      <td class="py-2 px-2 text-[11px] text-[#496B50]">
                        ${inst.status === 'Paid' ? `
                          <div class="font-mono text-[10px] text-[#202C24]">${inst.mode}</div>
                          <div class="text-[10px] text-[#496B50]">${this.formatDate(inst.paidDate)}</div>
                        ` : (inst.status === 'Missed' ? `
                          <span class="text-[#202C24]">${inst.missedReason || 'Delayed'}</span>
                        ` : (inst.status === 'Due Today' ? `
                          <span class="px-2 py-0.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] rounded-full font-bold text-[10px]">${I18n.t('client.statusDueToday')}</span>
                        ` : `Pending`))}
                      </td>
                      <td class="py-2 px-2 whitespace-nowrap">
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
        <div class="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-800">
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
        
        <!-- Borrower Profile Reference -->
        <div class="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-[#B6C9B2]">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-[#E8EFE5] text-[#202C24] flex items-center justify-center font-bold text-sm shrink-0 border border-[#B6C9B2]">${client.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <div>
              <h2 class="text-base font-bold text-[#202C24]">${client.name}</h2>
              <p class="text-xs text-[#496B50]">Customer ID: <strong class="text-[#202C24] font-mono">${client.id}</strong> | ${I18n.t('common.sector')}: <strong class="text-[#202C24]">${sector.name}</strong></p>
            </div>
          </div>
        </div>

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
