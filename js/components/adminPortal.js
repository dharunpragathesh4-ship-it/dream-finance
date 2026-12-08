// Dream Finance System - Administrator Management Portal

const AdminPortal = {
  activeTab: 'overview', // 'overview' | 'approvals' | 'agents' | 'sectors' | 'cycles' | 'reports'
  selectedReportMonth: null,
  selectedAgentReportId: null,
  agentReportFilters: { status: 'All', centre: 'All', dateFrom: '', dateTo: '' },

  setTab(tab) {
    this.activeTab = tab;
    if (tab !== 'agents') this.selectedAgentReportId = null;
    this.render();
  },

  viewAgentReport(agentId) {
    this.selectedAgentReportId = agentId;
    this.agentReportFilters = { status: 'All', centre: 'All', dateFrom: '', dateTo: '' };
    this.render();
  },

  closeAgentReport() {
    this.selectedAgentReportId = null;
    this.render();
  },

  setAgentReportFilter(key, value) {
    this.agentReportFilters[key] = value;
    this.render();
  },

  setReportMonth(month) {
    this.selectedReportMonth = month;
    this.render();
  },

  formatMonthLabel(ym) {
    if (!ym || !ym.includes('-')) return ym || '-';
    const [y, m] = ym.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  },

  formatShortDate(dateStr) {
    if (!dateStr || dateStr === '-') return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    // Top Navigation Tabs for Admin
    const pendingCount = store.state.pendingLoanRequests.filter(r => r.status === 'Pending Approval').length;
    const tabs = [
      { id: 'overview', label: I18n.t('admin.tabOverview') },
      { id: 'approvals', label: `${I18n.t('admin.tabApprovals')} (${pendingCount})` },
      { id: 'reports', label: I18n.t('admin.tabReports') },
      { id: 'agents', label: I18n.t('admin.tabAgents') },
      { id: 'sectors', label: I18n.t('admin.tabSectors') },
      { id: 'cycles', label: I18n.t('admin.tabCycles') }
    ];

    const tabsHtml = `
      <div class="flex flex-wrap justify-center gap-2 mb-6 border-b border-[#B6C9B2] pb-3">
        ${tabs.map(t => `
          <button onclick="AdminPortal.setTab('${t.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${this.activeTab === t.id ? 'bg-[#202C24] text-white' : 'bg-white text-[#496B50] border border-[#B6C9B2]'}">
            <span>${t.label}</span>
          </button>
        `).join('')}
      </div>
    `;

    let contentHtml = '';
    if (this.activeTab === 'overview') contentHtml = this.renderOverview();
    else if (this.activeTab === 'approvals') contentHtml = this.renderApprovals();
    else if (this.activeTab === 'reports') contentHtml = this.renderReports();
    else if (this.activeTab === 'agents') contentHtml = this.renderAgents();
    else if (this.activeTab === 'sectors') contentHtml = this.renderSectors();
    else if (this.activeTab === 'cycles') contentHtml = this.renderCycles();

    container.innerHTML = `
      <div class="max-w-6xl mx-auto">
        <div class="mb-6">
          <h2 class="text-2xl font-semibold text-[#202C24] tracking-tight">${I18n.t('admin.tabOverview')}</h2>
        </div>

        ${tabsHtml}
        <div id="adminTabContent">${contentHtml}</div>
      </div>
    `;
  },

  // 1. Executive Overview KPIs
  renderOverview() {
    const weeklyData = store.getWeeklyFinancialReport();
    const summary = weeklyData.summary;
    const activeLoans = store.state.loans.filter(l => l.status === 'Active');
    const totalDisbursed = activeLoans.reduce((sum, l) => sum + l.principal, 0);

    return `
      <div class="space-y-6">
        
        <!-- KPI Summary Bar -->
        <div class="bg-[#202C24] text-white rounded-[20px] border border-[#496B50]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">${I18n.t('admin.totalActiveLoans')}</div>
            <p class="text-2xl font-semibold text-white tabular-nums mt-1.5">${activeLoans.length} Loans</p>
            <p class="text-xs text-[#B6C9B2] tabular-nums mt-1">${I18n.t('admin.disbursedCapital')}: ₹${totalDisbursed.toLocaleString('en-IN')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">${I18n.t('admin.totalCollectionsToDate')}</div>
            <p class="text-2xl font-semibold text-white tabular-nums mt-1.5">₹${summary.totalCollected.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#B6C9B2] tabular-nums mt-1">${I18n.t('common.principal')}: ₹${summary.totalPrincipal.toLocaleString('en-IN')} · ${I18n.t('common.interest')}: ₹${summary.totalInterest.toLocaleString('en-IN')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">${I18n.t('admin.outstandingPrincipal')}</div>
            <p class="text-2xl font-semibold text-white tabular-nums mt-1.5">₹${summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#B6C9B2] tabular-nums mt-1">${I18n.t('admin.recoverablePortfolio')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">${I18n.t('admin.outstandingInterest')}</div>
            <p class="text-2xl font-semibold text-white tabular-nums mt-1.5">₹${summary.totalOutstandingInterest.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#B6C9B2] tabular-nums mt-1">${I18n.t('admin.totalDue')}: ₹${summary.grandTotalOutstanding.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <!-- Pending Approval Alert -->
        ${store.state.pendingLoanRequests.filter(r => r.status === 'Pending Approval').length > 0 ? `
          <div class="p-5 bg-[#E8EFE5] border border-[#B6C9B2] rounded-[12px] flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <div class="p-2 bg-[#E8EFE5] text-[#496B50] rounded-xl shrink-0"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg></div>
              <div>
                <h4 class="text-sm font-bold text-[#202C24]">
                  ${store.state.pendingLoanRequests.filter(r => r.status === 'Pending Approval').length} ${I18n.t('admin.pendingQueueAlert')}
                </h4>
              </div>
            </div>
            <button onclick="AdminPortal.setTab('approvals')" class="px-4 py-2 bg-[#496B50] text-white rounded-xl text-xs font-bold transition-all shrink-0">
              ${I18n.t('admin.reviewQueueBtn')}
            </button>
          </div>
        ` : ''}

        <!-- Cycle Distribution Table -->
        <div class="bg-white p-6 rounded-[12px] border border-[#B6C9B2]">
          <h3 class="text-base font-bold text-[#202C24] mb-4">${I18n.t('admin.cycleDistribution')}</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                  <th class="py-3 px-3">${I18n.t('receipt.cycle')}</th>
                  <th class="py-3 px-3">${I18n.t('common.principal')}</th>
                  <th class="py-3 px-3">${I18n.t('admin.activeBorrowers')}</th>
                  <th class="py-3 px-3">${I18n.t('client.paidCapital')}</th>
                  <th class="py-3 px-3">${I18n.t('client.paidInterest')}</th>
                  <th class="py-3 px-3">${I18n.t('admin.totalCollectionsToDate')}</th>
                  <th class="py-3 px-3">${I18n.t('client.outstandingPrincipal')}</th>
                  <th class="py-3 px-3">${I18n.t('client.outstandingInterest')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                ${weeklyData.cyclesData.map(c => `
                  <tr class="">
                    <td class="py-3 px-3 font-bold text-[#202C24]">${c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold">₹${c.principalAmount}</td>
                    <td class="py-3 px-3">${c.activeClients}</td>
                    <td class="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹${c.principalCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums text-[#496B50] font-bold">₹${c.interestCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹${c.totalEmiCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums text-[#202C24] font-bold">₹${c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums text-[#B93822] font-bold">₹${c.outstandingInterest.toLocaleString('en-IN')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;
  },

  // 2. Loan Approvals Queue (FR-14, FR-R4)
  renderApprovals() {
    const pending = store.state.pendingLoanRequests.filter(r => r.status === 'Pending Approval');

    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.approvalsQueueTitle')}</h3>
          </div>
          <span class="text-xs font-bold text-[#496B50] bg-[#E8EFE5] px-3 py-1.5 rounded-xl border border-[#B6C9B2]">
            Queue: ${pending.length}
          </span>
        </div>

        ${pending.length === 0 ? `
          <div class="bg-white rounded-[12px] p-12 text-center border border-[#B6C9B2] text-[#496B50] text-xs">
            <div class="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-2"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg></div>
            <p class="font-bold text-[#202C24] text-sm">${I18n.t('admin.allReviewedTitle')}</p>
            <p class="mt-1">${I18n.t('admin.allReviewedDesc')}</p>
          </div>
        ` : `
          <div class="space-y-6">
            ${pending.map(req => `
              <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
                
                <!-- Application Header -->
                <div class="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div class="flex flex-wrap items-center gap-2.5">
                      <h4 class="text-lg font-semibold text-white">${req.clientName}</h4>
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/10 text-[#B6C9B2] tabular-nums">
                        ${req.cycleName.replace(/\s*\([^)]*\)/g, '')} · ₹${Number(req.principal).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p class="text-xs text-[#B6C9B2] tabular-nums mt-1">
                      ${req.id} · Agent: ${req.agentName} · Centre: ${req.sectorName === 'Pamban Fishing Village' ? 'Pamban' : req.sectorName}
                    </p>
                  </div>

                  <div class="text-left sm:text-right">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#B6C9B2]">Credit Score</div>
                    <div class="flex sm:justify-end items-baseline gap-2 mt-0.5">
                      <span class="text-xl font-semibold text-white tabular-nums">${req.checklist?.creditScore || 780} / 900</span>
                      <span class="text-xs font-medium text-[#B6C9B2]">${req.checklist?.riskRating || 'Low Risk (Grade A)'}</span>
                    </div>
                  </div>
                </div>

                <!-- Assessment & Offline Verification -->
                <div class="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E8EFE5]">
                  
                  <!-- Field Assessment -->
                  <div class="p-6 space-y-3">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">
                      Field Assessment
                    </div>
                    <dl class="space-y-2 text-xs">
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">Residence</dt>
                        <dd class="text-[#202C24] font-medium text-right">${req.checklist?.residenceStability || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">House</dt>
                        <dd class="text-[#202C24] font-medium text-right">${req.checklist?.houseOwnership || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">Income</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums text-right">${req.checklist?.householdIncome || '₹16,000/mo'}</dd>
                      </div>
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">References</dt>
                        <dd class="text-[#202C24] font-medium text-right">${req.checklist?.communityReferences || 'Community verified'}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- Offline Verification & Physical Visit -->
                  <div class="p-6 space-y-3">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">
                      Verification &amp; Field Visit
                    </div>
                    <dl class="space-y-2 text-xs">
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">Verification Status</dt>
                        <dd class="text-[#496B50] font-semibold">${req.kycVerification?.documentStatus && !req.kycVerification.documentStatus.includes('Online') ? req.kycVerification.documentStatus : 'Verified (Offline)'}</dd>
                      </div>
                      <div class="flex justify-between gap-4">
                        <dt class="text-[#496B50] shrink-0">Visit Date</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums">${this.formatShortDate(req.inPersonVisit?.visitDate || '2026-11-24')}</dd>
                      </div>
                      <div class="pt-1">
                        <dt class="text-[#496B50]">Field Note</dt>
                        <dd class="text-[#202C24] leading-relaxed mt-0.5">${req.inPersonVisit?.agentRecommendation || 'Recommended for approval.'}</dd>
                      </div>
                    </dl>
                  </div>

                </div>

                <!-- Approval Actions (FR-14 & FR-R4) -->
                <div class="px-6 py-4 bg-[#E8EFE5]/45 border-t border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5 text-xs">
                    <label for="disbMode_${req.id}" class="text-[#496B50] font-medium">${I18n.t('admin.disbursementMode')}</label>
                    <select id="disbMode_${req.id}" class="bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 font-medium text-[#202C24]">
                      <option value="Direct Bank Transfer (NEFT)">Direct Bank Transfer (NEFT)</option>
                      <option value="Branch Cash Counter">Branch Cash Counter</option>
                      <option value="UPI Direct Payout">UPI Direct Payout</option>
                    </select>
                  </div>

                  <div class="flex items-center gap-2.5">
                    <button onclick="AdminPortal.promptReject('${req.id}')" class="px-4 py-2 bg-white border border-[#B6C9B2] text-[#B93822] text-xs font-semibold rounded-[8px]">
                      ${I18n.t('admin.rejectBtn')}
                    </button>
                    <button onclick="AdminPortal.approveRequest('${req.id}')" class="px-4 py-2 bg-[#496B50] text-white text-xs font-semibold rounded-[8px] tabular-nums">
                      ${I18n.t('admin.approveDisburseBtn')} (₹${Number(req.principal).toLocaleString('en-IN')})
                    </button>
                  </div>
                </div>

              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  approveRequest(requestId) {
    const disbMode = document.getElementById(`disbMode_${requestId}`)?.value || 'Direct Bank Transfer (NEFT)';
    const ref = `DISB-RMS-${Date.now().toString().slice(-4)}`;

    try {
      const loan = store.approveLoanRequest(requestId, disbMode, ref);
      alert(`Loan ${loan.id} Approved!
Principal ₹${loan.principal} disbursed to ${loan.clientName}.
Automated ${loan.tenureWeeks}-week EMI schedule generated with weekly EMI of ₹${loan.weeklyEmi}.`);
      this.render();
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  promptReject(requestId) {
    const reason = prompt("Enter mandatory rejection reason for this loan request:");
    if (!reason) return;

    try {
      store.rejectLoanRequest(requestId, reason);
      alert("Loan request rejected and recorded in audit log.");
      this.render();
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  // 3. Monthly & Overall Company Financial Reports (Active + Closed Accounts)
  renderReports() {
    const report = store.getCompanyFinancialReport(this.selectedReportMonth);
    const summary = report.summary;
    const cm = report.currentMonth;

    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-semibold text-[#202C24]">${I18n.t('admin.reportsTitle')}</h3>
            <p class="text-xs text-[#496B50] mt-0.5">${I18n.t('admin.reportsSubtitle')}</p>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="window.print()" class="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px] flex items-center gap-1.5">
              <span>${I18n.t('admin.printReport')}</span>
            </button>
          </div>
        </div>

        <!-- 1. Overall Finance Company Position (Active + Closed) -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
            <h4 class="text-sm font-semibold text-[#202C24]">Company Portfolio</h4>
            <span class="text-xs text-[#496B50] tabular-nums font-medium">${summary.activeLoansCount} Active · ${summary.closedLoansCount} Closed</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th class="py-3 pl-6 pr-3 text-left">Cycle</th>
                  <th class="py-3 px-3 text-left">Accounts</th>
                  <th class="py-3 px-3 text-right">Disbursed</th>
                  <th class="py-3 px-3 text-right">Principal Recovered</th>
                  <th class="py-3 px-3 text-right">Interest Earned</th>
                  <th class="py-3 px-3 text-right">Total Recovered</th>
                  <th class="py-3 px-3 text-right">Outstanding Principal</th>
                  <th class="py-3 px-3 text-right">Outstanding Interest</th>
                  <th class="py-3 pl-3 pr-6 text-right">Total Outstanding</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${report.cyclesData.map(c => `
                  <tr>
                    <td class="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">${c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                    <td class="py-3.5 px-3 tabular-nums whitespace-nowrap">
                      <span class="font-semibold text-[#202C24]">${c.totalAccounts}</span>
                      <span class="text-[#496B50] ml-1.5">${c.activeClients} Active · ${c.closedClients} Closed</span>
                    </td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹${c.totalDisbursed.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${c.principalCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${c.interestCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${c.totalEmiCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${c.outstandingInterest.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹${c.totalOutstanding.toLocaleString('en-IN')}</td>
                  </tr>
                `).join('')}
                <tr class="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                  <td class="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                  <td class="py-3.5 px-3 tabular-nums whitespace-nowrap">
                    <span class="font-semibold text-[#202C24]">${summary.totalLoansCount}</span>
                    <span class="text-[#496B50] ml-1.5">${summary.activeLoansCount} Active · ${summary.closedLoansCount} Closed</span>
                  </td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${summary.totalDisbursed.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${summary.totalPrincipal.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${summary.totalInterest.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${summary.totalCollected.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${summary.totalOutstandingInterest.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹${summary.grandTotalOutstanding.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 2. Monthly Portfolio (Selected Month via Dropdown) -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 class="text-sm font-semibold text-[#202C24]">Monthly Portfolio</h4>
            <div class="flex items-center gap-2 text-xs">
              <label for="reportMonthSelect" class="text-[#496B50] font-medium">Month</label>
              <select id="reportMonthSelect" onchange="AdminPortal.setReportMonth(this.value)" class="bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 font-medium text-[#202C24]">
                ${report.availableMonths.map(m => `
                  <option value="${m}" ${m === report.selectedMonth ? 'selected' : ''}>${this.formatMonthLabel(m)} (${m})</option>
                `).join('')}
              </select>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th class="py-3 pl-6 pr-3 text-left">Cycle</th>
                  <th class="py-3 px-3 text-right">Disbursed</th>
                  <th class="py-3 px-3 text-right">Principal Collected</th>
                  <th class="py-3 px-3 text-right">Interest Earned</th>
                  <th class="py-3 pl-3 pr-6 text-right">Total Collected</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${report.currentMonthCycles.map(c => `
                  <tr>
                    <td class="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">${c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹${c.disbursedAmount.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${c.principalCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${c.interestCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹${c.totalCollected.toLocaleString('en-IN')}</td>
                  </tr>
                `).join('')}
                <tr class="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                  <td class="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${cm.disbursedAmount.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹${cm.totalPrincipal.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹${cm.totalInterest.toLocaleString('en-IN')}</td>
                  <td class="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹${cm.totalCollected.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3. Closed Accounts Register -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
            <h4 class="text-sm font-semibold text-[#202C24]">Closed Accounts</h4>
            <span class="text-xs text-[#496B50] tabular-nums font-medium">${report.closedAccounts.length} Accounts</span>
          </div>
          ${report.closedAccounts.length === 0 ? `
            <div class="p-8 text-center text-xs text-[#496B50]">No closed loan accounts recorded yet.</div>
          ` : `
            <div class="overflow-x-auto">
              <table class="w-full text-xs">
                <thead>
                  <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                    <th class="py-3 pl-6 pr-3 text-left">Loan ID</th>
                    <th class="py-3 px-3 text-left">Borrower</th>
                    <th class="py-3 px-3 text-left">Centre</th>
                    <th class="py-3 px-3 text-left">Closed On</th>
                    <th class="py-3 px-3 text-right">Principal</th>
                    <th class="py-3 px-3 text-right">Interest</th>
                    <th class="py-3 pl-3 pr-6 text-right">Total Settled</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E8EFE5]">
                  ${report.closedAccounts.map(acc => `
                    <tr>
                      <td class="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div class="font-semibold text-[#202C24] tabular-nums">${acc.loanId}</div>
                        <div class="text-[11px] text-[#496B50]">${acc.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                      </td>
                      <td class="py-3.5 px-3 whitespace-nowrap">
                        <div class="font-semibold text-[#202C24]">${acc.clientName}</div>
                        <div class="text-[11px] text-[#496B50] tabular-nums">${acc.mobile}</div>
                      </td>
                      <td class="py-3.5 px-3 whitespace-nowrap">
                        <div class="font-medium text-[#202C24]">${acc.sectorName}</div>
                        <div class="text-[11px] text-[#496B50]">${acc.agentName}</div>
                      </td>
                      <td class="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">${this.formatShortDate(acc.closureDate)}</td>
                      <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">₹${acc.paidPrincipal.toLocaleString('en-IN')}</td>
                      <td class="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">₹${acc.paidInterest.toLocaleString('en-IN')}</td>
                      <td class="py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">₹${acc.totalPaidAmount.toLocaleString('en-IN')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

      </div>
    `;
  },

  exportReportsCSV() {
    const report = store.getCompanyFinancialReport(this.selectedReportMonth);
    const s = report.summary;
    let csv = "OVERALL COMPANY PORTFOLIO (ACTIVE + CLOSED)\n";
    csv += "Total Accounts,Active Accounts,Closed Accounts,Total Disbursed,Principal Recovered,Interest Earned,Total Recovered,Active Outstanding\n";
    csv += `${s.totalLoansCount},${s.activeLoansCount},${s.closedLoansCount},${s.totalDisbursed},${s.totalPrincipal},${s.totalInterest},${s.totalCollected},${s.grandTotalOutstanding}\n\n`;

    csv += "CYCLE BREAKDOWN (ACTIVE + CLOSED)\n";
    csv += "Cycle Name,Ticket Size,Active Borrowers,Closed Borrowers,Total Disbursed,Principal Collected,Interest Collected,Total Collected,Active Outstanding\n";
    report.cyclesData.forEach(c => {
      csv += `"${c.cycleName.replace(/\s*\([^)]*\)/g, '')}",${c.principalAmount},${c.activeClients},${c.closedClients},${c.totalDisbursed},${c.principalCollected},${c.interestCollected},${c.totalEmiCollected},${c.totalOutstanding}\n`;
    });

    csv += "\nMONTHLY BREAKDOWN\n";
    csv += "Month,Active Inflow,Closed Settled,Total Principal,Total Interest,Total Collected,Disbursed Amount,Loans Disbursed,Accounts Closed\n";
    report.monthlyHistory.forEach(m => {
      csv += `${m.month},${m.activePrincipal + m.activeInterest},${m.closedPrincipal + m.closedInterest},${m.totalPrincipal},${m.totalInterest},${m.totalCollected},${m.disbursedAmount},${m.disbursedCount},${m.closedCount}\n`;
    });

    csv += "\nCLOSED ACCOUNTS REGISTER\n";
    csv += "Loan ID,Client ID,Client Name,Mobile,Cycle,Centre,Agent,Disbursed Date,Closure Date,Principal Paid,Interest Paid,Total Settled,Certificate No,Remarks\n";
    report.closedAccounts.forEach(acc => {
      csv += `"${acc.loanId}","${acc.clientId}","${acc.clientName}","${acc.mobile}","${acc.cycleName.replace(/\s*\([^)]*\)/g, '')}","${acc.sectorName}","${acc.agentName}","${acc.disbursedDate}","${acc.closureDate}",${acc.paidPrincipal},${acc.paidInterest},${acc.totalPaidAmount},"${acc.closureCertificateNo}","${String(acc.settlementRemarks).replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `DreamFinance_Company_Report_${new Date().toISOString().substring(0, 10)}.csv`;
    link.click();
  },

  // 4. Collection Agents Management (FR-15, FR-16)
  renderAgents() {
    if (this.selectedAgentReportId) {
      return this.renderAgentReport(this.selectedAgentReportId);
    }

    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.agentsTitle')}</h3>
          </div>
          <button onclick="AdminPortal.openAddAgentModal()" class="px-4 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5">
            <span>${I18n.t('admin.addAgentBtn')}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${store.state.agents.map(agent => {
            const isActive = agent.status === 'Active';
            const rep = store.getAgentReferralReport(agent.id);
            const onTimePct = rep ? rep.kpis.onTimePct : 100;
            const overdueCount = rep ? rep.kpis.overdueBorrowersCount : 0;
            const centreLabel = rep && rep.assignedCentreNames.length > 0 ? rep.assignedCentreNames.join(', ') : 'None';

            const onTimeChipCls = onTimePct >= 90
              ? 'bg-[#E8EFE5] text-[#496B50]'
              : onTimePct >= 75
                ? 'bg-[#E8EFE5] text-[#202C24]'
                : 'bg-[#FEE2E2] text-[#991B1B]';

            const overdueChipCls = overdueCount === 0
              ? 'bg-[#E8EFE5] text-[#496B50]'
              : overdueCount === 1
                ? 'bg-[#E8EFE5] text-[#202C24]'
                : 'bg-[#FEE2E2] text-[#991B1B]';

            return `
              <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden flex flex-col justify-between">
                <div>
                  <div class="px-6 py-5 border-b border-[#E8EFE5] flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div class="flex items-center gap-2.5">
                        <h4 class="text-base font-semibold text-[#202C24]">${agent.name}</h4>
                        <span class="text-xs text-[#496B50] tabular-nums">${agent.id}</span>
                        <span class="text-[11px] font-semibold ${isActive ? 'text-[#496B50]' : 'text-[#B93822]'}">
                          · ${isActive ? I18n.t('common.active') : I18n.t('common.inactive')}
                        </span>
                      </div>
                      <p class="text-xs text-[#496B50] tabular-nums mt-1">${agent.mobile} · ${agent.email}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${onTimeChipCls}">
                        On-time: ${onTimePct}%
                      </span>
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${overdueChipCls}">
                        Overdue: ${overdueCount} ${overdueCount === 1 ? 'borrower' : 'borrowers'}
                      </span>
                    </div>
                  </div>

                  <div class="grid grid-cols-2 divide-x divide-[#E8EFE5]">
                    <div class="px-6 py-4">
                      <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.assignedSectors')}</div>
                      <p class="text-xs font-semibold text-[#202C24] mt-1">${centreLabel}</p>
                    </div>
                    <div class="px-6 py-4">
                      <div class="text-[10px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.lifetimeCollections')}</div>
                      <p class="text-base font-semibold text-[#202C24] tabular-nums mt-0.5">₹${agent.totalCollections?.toLocaleString('en-IN') || 0}</p>
                    </div>
                  </div>

                  ${!isActive && agent.deactivatedReason ? `
                    <div class="px-6 py-2.5 border-t border-[#E8EFE5] text-[11px] text-[#496B50]">
                      ${agent.deactivatedReason}
                    </div>
                  ` : ''}
                </div>

                <div class="px-6 pb-5 pt-2 flex flex-wrap items-center justify-end gap-2">
                  <button onclick="AdminPortal.viewAgentReport('${agent.id}')" class="px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-[#202C24] text-white">
                    View Report
                  </button>
                  <button onclick="AdminPortal.toggleAgentStatus('${agent.id}')" class="px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-white border ${isActive ? 'border-[#B6C9B2] text-[#B93822]' : 'border-[#B6C9B2] text-[#496B50]'}">
                    ${isActive ? I18n.t('admin.deactivateAgent') : I18n.t('admin.activateAgent')}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  renderAgentReport(agentId) {
    const rep = store.getAgentReferralReport(agentId);
    if (!rep) {
      this.selectedAgentReportId = null;
      return this.renderAgents();
    }

    const { agent, assignedCentreNames, kpis, borrowerRows, ageingBuckets, monthlyTrend, isAutoFlagged, flagReasons, fairness, queryLog } = rep;
    const isActive = agent.status === 'Active';
    const filters = this.agentReportFilters;

    const filteredRows = borrowerRows.filter(r => {
      if (filters.status !== 'All' && r.status !== filters.status) return false;
      if (filters.centre !== 'All' && r.sectorName !== filters.centre) return false;
      if (filters.dateFrom && r.disbursedDate !== '-' && r.disbursedDate < filters.dateFrom) return false;
      if (filters.dateTo && r.disbursedDate !== '-' && r.disbursedDate > filters.dateTo) return false;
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
        <!-- Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button onclick="AdminPortal.closeAgentReport()" class="px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs font-semibold rounded-[8px]">
            ← Collection Agents
          </button>
          <button onclick="window.print()" class="px-3.5 py-2 bg-[#202C24] text-white text-xs font-semibold rounded-[8px]">
            Print Report
          </button>
        </div>

        <!-- Unified Agent Header & KPI Strip -->
        <div class="rounded-[20px] border border-[#B6C9B2] overflow-hidden bg-white">
          <div class="bg-[#202C24] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div class="flex flex-wrap items-center gap-2.5">
                <h3 class="text-xl font-semibold text-white">${agent.name}</h3>
                <span class="text-xs text-[#B6C9B2] tabular-nums">${agent.id}</span>
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/10 text-[#B6C9B2]">
                  ${agent.status}
                </span>
                ${isAutoFlagged ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#B93822] text-white">Review Flagged</span>` : ''}
              </div>
              <div class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#B6C9B2]">
                <span>Centres: <strong class="text-white font-medium">${assignedCentreNames.length > 0 ? assignedCentreNames.join(', ') : 'None'}</strong></span>
                <span>Joined: <strong class="text-white font-medium tabular-nums">${this.formatShortDate(agent.joinedDate)}</strong></span>
                ${!isActive && agent.deactivatedDate ? `<span>Deactivated: <strong class="text-white font-medium tabular-nums">${this.formatShortDate(agent.deactivatedDate)}</strong></span>` : ''}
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
                const labelY = pt.onTimePct <= 15 ? y - 8 : y - 8;
                return `
                  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#202C24" />
                  <text x="${x.toFixed(1)}" y="${svgH - 6}" text-anchor="middle" font-size="10" fill="#496B50">${this.formatMonthLabel(pt.month).split(' ')[0]}</text>
                  <text x="${x.toFixed(1)}" y="${Math.max(12, labelY).toFixed(1)}" text-anchor="middle" font-size="10" fill="#202C24" font-weight="600">${pt.onTimePct}%</text>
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
              <select onchange="AdminPortal.setAgentReportFilter('status', this.value)" class="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]">
                ${['All', 'On track', 'Late'].map(st => `<option value="${st}" ${filters.status === st ? 'selected' : ''}>Status: ${st}</option>`).join('')}
              </select>
              <select onchange="AdminPortal.setAgentReportFilter('centre', this.value)" class="bg-white border border-[#B6C9B2] rounded-[8px] px-2.5 py-1.5 text-[#202C24]">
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
                  <th class="py-3 px-3 text-left">Last Follow-Up</th>
                  <th class="py-3 pl-3 pr-6 text-right"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${filteredRows.length === 0 ? `
                  <tr><td colspan="9" class="py-8 text-center text-[#496B50]">No referred borrowers match the selected filters.</td></tr>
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
                      ${r.reasonCode && r.reasonCode !== 'None' ? `<div class="text-[10px] text-[#496B50] mt-0.5">${r.reasonCode}</div>` : ''}
                    </td>
                    <td class="py-3.5 px-3 max-w-xs">
                      <div class="tabular-nums font-medium text-[#202C24]">${this.formatShortDate(r.lastFollowUpDate)}</div>
                      <div class="text-[11px] text-[#496B50] truncate">${r.lastFollowUpNote}</div>
                    </td>
                    <td class="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <button onclick="AdminPortal.openFollowUpModal('${agent.id}', '${r.clientId}', '${r.loanId}', '${r.borrowerName.replace(/'/g, "\\'")}')" class="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-[11px] font-medium">
                        Follow-up
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Agent Query Log -->
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div class="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
            <h4 class="text-sm font-semibold text-[#202C24]">Agent Query Log</h4>
            <button onclick="AdminPortal.openRaiseQueryModal('${agent.id}')" class="px-3 py-1.5 bg-[#202C24] text-white text-xs font-semibold rounded-[8px]">
              + Raise Query
            </button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#E8EFE5]">
                  <th class="py-3 pl-6 pr-3 text-left">Date</th>
                  <th class="py-3 px-3 text-left">Borrower</th>
                  <th class="py-3 px-3 text-left">Issue</th>
                  <th class="py-3 px-3 text-left">Agent's Response</th>
                  <th class="py-3 px-3 text-left">Admin Remark</th>
                  <th class="py-3 px-3 text-left">Status</th>
                  <th class="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5]">
                ${queryLog.length === 0 ? `
                  <tr><td colspan="7" class="py-8 text-center text-[#496B50]">No queries raised against this agent.</td></tr>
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
                      <button onclick="AdminPortal.openUpdateQueryModal('${q.id}')" class="px-2.5 py-1 bg-white border border-[#B6C9B2] text-[#202C24] rounded-[8px] text-[11px] font-medium">
                        Update / Decide
                      </button>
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

  exportAgentReportCSV(agentId) {
    const rep = store.getAgentReferralReport(agentId);
    if (!rep) return;
    let csv = `AGENT REFERRAL PERFORMANCE REPORT\n`;
    csv += `Agent Name,Agent ID,Status,Joined Date,On-Time EMI %,Borrowers Referred,Active Loans,Total Disbursed,Overdue Borrowers,Overdue Amount\n`;
    csv += `"${rep.agent.name}","${rep.agent.id}","${rep.agent.status}","${rep.agent.joinedDate}",${rep.kpis.onTimePct}%,${rep.kpis.borrowersReferred},${rep.kpis.activeLoans},${rep.kpis.totalDisbursed},${rep.kpis.overdueBorrowersCount},${rep.kpis.totalOverdueAmount}\n\n`;
    csv += `REFERRED BORROWERS\n`;
    csv += `Borrower,Loan ID,Centre,EMI,EMIs Paid,Total EMIs,Days Overdue,Overdue Amount,Status,Reason Code,Last Follow-Up\n`;
    rep.borrowerRows.forEach(r => {
      csv += `"${r.borrowerName}","${r.loanId}","${r.sectorName}",${r.weeklyEmi},${r.paidWeeks},${r.totalWeeks},${r.daysOverdue},${r.overdueAmount},"${r.status}","${r.reasonCode}","${r.lastFollowUpDate}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `DreamFinance_Agent_Report_${rep.agent.id}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  },

  openFollowUpModal(agentId, clientId, loanId, borrowerName) {
    const html = `
      <div id="agentActionModal" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
            <h3 class="text-sm font-semibold text-[#202C24]">Log Follow-Up · ${borrowerName}</h3>
            <button onclick="document.getElementById('agentActionModal').remove()" class="text-[#496B50]">✕</button>
          </div>
          <form onsubmit="AdminPortal.submitFollowUp(event, '${agentId}', '${clientId}', '${loanId}')" class="space-y-3">
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Follow-Up Type</label>
              <select id="fuType" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                <option value="Call">Phone Call</option>
                <option value="Home Visit">Home Visit</option>
                <option value="Promise to Pay">Promise to Pay</option>
              </select>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Reason Code</label>
              <select id="fuReason" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                <option value="None">None / On Track</option>
                <option value="Medical">Medical</option>
                <option value="Flood">Flood / Weather</option>
                <option value="Job Loss">Job Loss</option>
                <option value="Wilful Default">Wilful Default</option>
              </select>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Outcome / Notes *</label>
              <textarea id="fuOutcome" required rows="3" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" placeholder="Record call/visit outcome and promise-to-pay date..."></textarea>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="document.getElementById('agentActionModal').remove()" class="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold">Save Follow-Up</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  },

  submitFollowUp(event, agentId, clientId, loanId) {
    event.preventDefault();
    store.addFollowUpLog({
      agentId,
      clientId,
      loanId,
      type: document.getElementById('fuType').value,
      reasonCode: document.getElementById('fuReason').value,
      outcome: document.getElementById('fuOutcome').value
    });
    document.getElementById('agentActionModal').remove();
    this.render();
  },

  openRaiseQueryModal(agentId) {
    const rep = store.getAgentReferralReport(agentId);
    if (!rep) return;
    const html = `
      <div id="agentActionModal" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
            <h3 class="text-sm font-semibold text-[#202C24]">Raise Formal Query · ${rep.agent.name}</h3>
            <button onclick="document.getElementById('agentActionModal').remove()" class="text-[#496B50]">✕</button>
          </div>
          <form onsubmit="AdminPortal.submitRaiseQuery(event, '${agentId}')" class="space-y-3">
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Borrower &amp; Loan</label>
              <select id="qryBorrowerSelect" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                ${rep.borrowerRows.map(r => `<option value="${r.clientId}|${r.loanId}|${r.borrowerName}">${r.borrowerName} (${r.loanId} · ${r.status})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Issue Details *</label>
              <textarea id="qryIssue" required rows="3" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" placeholder="Specify missed EMIs, days overdue, and amount..."></textarea>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Response Deadline (Working Days)</label>
              <input id="qryDeadlineDays" type="number" value="3" min="1" max="14" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2 tabular-nums" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="document.getElementById('agentActionModal').remove()" class="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-[#202C24] text-white rounded-[8px] font-semibold">Issue Notice</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  },

  submitRaiseQuery(event, agentId) {
    event.preventDefault();
    const [clientId, loanId, borrowerName] = document.getElementById('qryBorrowerSelect').value.split('|');
    store.raiseAgentQuery({
      agentId,
      clientId,
      loanId,
      borrowerName,
      issue: document.getElementById('qryIssue').value,
      deadlineDays: document.getElementById('qryDeadlineDays').value
    });
    document.getElementById('agentActionModal').remove();
    this.render();
  },

  openUpdateQueryModal(queryId) {
    const q = (store.state.agentQueryLog || []).find(item => item.id === queryId);
    if (!q) return;
    const html = `
      <div id="agentActionModal" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[20px] max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#E8EFE5]">
            <h3 class="text-sm font-semibold text-[#202C24]">Query Decision · ${q.borrowerName}</h3>
            <button onclick="document.getElementById('agentActionModal').remove()" class="text-[#496B50]">✕</button>
          </div>
          <form onsubmit="AdminPortal.submitUpdateQuery(event, '${queryId}')" class="space-y-3">
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Agent's Written Response</label>
              <textarea id="uqResponse" rows="2" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">${q.agentResponse || ''}</textarea>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Action Plan</label>
              <input id="uqPlan" type="text" value="${q.actionPlan || ''}" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2" placeholder="e.g. Home visit & promise-to-pay date" />
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Admin Remark</label>
              <textarea id="uqRemark" rows="2" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">${q.adminRemark || ''}</textarea>
            </div>
            <div>
              <label class="block font-medium text-[#202C24] mb-1">Decision Status</label>
              <select id="uqStatus" class="w-full bg-white border border-[#B6C9B2] rounded-[8px] p-2">
                ${['Open', 'Resolved', 'Escalated'].map(st => `<option value="${st}" ${q.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="document.getElementById('agentActionModal').remove()" class="px-3.5 py-2 border border-[#B6C9B2] rounded-[8px] font-medium">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-[#496B50] text-white rounded-[8px] font-semibold">Save Decision</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  },

  submitUpdateQuery(event, queryId) {
    event.preventDefault();
    store.updateAgentQuery({
      queryId,
      agentResponse: document.getElementById('uqResponse').value,
      actionPlan: document.getElementById('uqPlan').value,
      adminRemark: document.getElementById('uqRemark').value,
      status: document.getElementById('uqStatus').value
    });
    document.getElementById('agentActionModal').remove();
    this.render();
  },

  openAddAgentModal() {
    const modalHtml = `
      <div id="addAgentModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[12px]-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
            <h3 class="text-base font-bold text-[#202C24]">${I18n.t('admin.addAgentBtn')}</h3>
            <button onclick="document.getElementById('addAgentModalBackdrop').remove()" class="text-[#496B50]">✕</button>
          </div>

          <form onsubmit="AdminPortal.submitNewAgent(event)" class="space-y-3">
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Agent Full Name *</label>
              <input type="text" id="newAgentName" required placeholder="e.g. Anandha Kumar" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Mobile Number (Login ID) *</label>
              <input type="tel" id="newAgentMobile" required placeholder="10-digit phone" value="9843109922" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Initial Password *</label>
              <input type="password" required value="Dream@2026" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">${I18n.t('admin.assignedSectors')}</label>
              <div class="space-y-1.5 p-2 bg-[#E8EFE5]/70 rounded-xl border border-[#B6C9B2] max-h-32 overflow-y-auto">
                ${store.state.sectors.map(s => `
                  <label class="flex items-center gap-2 text-[11px]">
                    <input type="checkbox" name="agentSectors" value="${s.id}" class="text-[#496B50] rounded">
                    <span>${s.name} (${s.id})</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button type="button" onclick="document.getElementById('addAgentModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-[#496B50]">${I18n.t('common.cancel')}</button>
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

  submitNewAgent(event) {
    event.preventDefault();
    const name = document.getElementById('newAgentName').value;
    const mobile = document.getElementById('newAgentMobile').value;
    const selectedSectors = Array.from(document.querySelectorAll('input[name="agentSectors"]:checked')).map(cb => cb.value);

    try {
      store.addAgent({ name, mobile, assignedSectors: selectedSectors });
      document.getElementById('addAgentModalBackdrop').remove();
      this.render();
      alert(`Agent ${name} created successfully!`);
    } catch (e) {
      alert("Error: " + e.message);
    }
  },

  toggleAgentStatus(agentId) {
    const agent = store.state.agents.find(a => a.id === agentId);
    if (!agent) return;

    if (agent.status === 'Active') {
      const reason = prompt(`Enter reason for deactivating agent ${agent.name} (e.g. Left company / Resigned). All historical loan and payment records are preserved:`);
      if (!reason) return;
      store.toggleAgentStatus(agentId, reason);
    } else {
      store.toggleAgentStatus(agentId);
    }
    this.render();
  },

  // 5. Sectors Management (FR-17)
  renderSectors() {
    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.sectorsTitle')}</h3>
          </div>
          <button onclick="AdminPortal.openAddSectorModal()" class="px-4 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5">
            <span>${I18n.t('admin.addSectorBtn')}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${store.state.sectors.map(sector => {
            const clientCount = store.state.loans.filter(l => l.sectorId === sector.id && l.status === 'Active').length;
            const defaultAgent = store.state.agents.find(a => a.id === sector.defaultAgentId);
            return `
              <div class="bg-white rounded-[12px] p-5 border border-[#B6C9B2]">
                <div class="flex justify-between items-center mb-2">
                  <span class="tabular-nums text-xs text-[#496B50] font-bold">${sector.id}</span>
                  <span class="px-2 py-0.5 bg-[#E8EFE5] text-[#496B50] text-[10px] font-bold rounded-full">
                    ${clientCount} ${I18n.t('admin.totalActiveLoans')}
                  </span>
                </div>
                <h4 class="text-base font-bold text-[#202C24]">${sector.name}</h4>
                <p class="text-xs text-[#496B50] mt-0.5">${sector.locality}</p>

                <div class="mt-4 pt-3 border-t border-[#E8EFE5] text-xs space-y-1">
                  <p class="text-[#496B50]">Collection Days: <strong class="text-[#202C24]">${sector.collectionDays.join(', ')}</strong></p>
                  <p class="text-[#496B50]">Primary Agent: <strong class="text-[#202C24]">${defaultAgent ? defaultAgent.name : 'Unassigned'}</strong></p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  openAddSectorModal() {
    const modalHtml = `
      <div id="addSectorModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[12px]-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
            <h3 class="text-base font-bold text-[#202C24]">${I18n.t('admin.addSectorBtn')}</h3>
            <button onclick="document.getElementById('addSectorModalBackdrop').remove()" class="text-[#496B50]">✕</button>
          </div>

          <form onsubmit="AdminPortal.submitNewSector(event)" class="space-y-3">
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
                ${store.state.agents.filter(a => a.status === 'Active').map(a => `<option value="${a.id}">${a.name} (${a.id})</option>`).join('')}
              </select>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button type="button" onclick="document.getElementById('addSectorModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-[#496B50]">${I18n.t('common.cancel')}</button>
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

  // 6. Loan Cycle Management (FR-18)
  renderCycles() {
    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.cyclesTitle')}</h3>
          </div>
          <button onclick="AdminPortal.openAddCycleModal()" class="px-4 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5">
            <span>${I18n.t('admin.addCycleBtn')}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${store.state.loanCycles.map(cycle => `
            <div class="bg-white rounded-[20px] p-6 border border-[#B6C9B2]">
              <h4 class="text-xl font-semibold text-[#202C24]">${cycle.name}</h4>

              <div class="grid grid-cols-2 gap-3 mt-4 p-4 bg-[#E8EFE5]/70 rounded-[12px] border border-[#E8EFE5] text-xs">
                <div>
                  <span class="text-[#496B50] font-medium">${I18n.t('common.principal')}:</span>
                  <p class="text-lg font-semibold text-[#202C24] tabular-nums">₹${cycle.principal.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <span class="text-[#496B50] font-medium">${I18n.t('admin.cycleInterest')}:</span>
                  <p class="text-lg font-semibold text-[#496B50] tabular-nums">₹${cycle.interest.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <span class="text-[#496B50] font-medium">${I18n.t('admin.cycleRepayable')}:</span>
                  <p class="text-lg font-semibold text-[#496B50] tabular-nums">₹${cycle.totalRepayable.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <span class="text-[#496B50] font-medium">${I18n.t('admin.cycleWeeklyEmi')}:</span>
                  <p class="text-lg font-semibold text-[#202C24] tabular-nums">₹${cycle.weeklyEmi}/wk</p>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  openAddCycleModal() {
    const modalHtml = `
      <div id="addCycleModalBackdrop" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-[12px]-2xl max-w-md w-full border border-[#B6C9B2] p-6 space-y-4 text-xs">
          <div class="flex justify-between items-center pb-3 border-b border-[#B6C9B2]">
            <h3 class="text-base font-bold text-[#202C24]">${I18n.t('admin.addCycleBtn')}</h3>
            <button onclick="document.getElementById('addCycleModalBackdrop').remove()" class="text-[#496B50]">✕</button>
          </div>

          <form onsubmit="AdminPortal.submitNewCycle(event)" class="space-y-3">
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Cycle Name *</label>
              <input type="text" id="newCycName" required placeholder="e.g. Cycle C (Enterprise Boost)" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-bold text-[#202C24] mb-1">${I18n.t('common.principal')} (₹) *</label>
                <input type="number" id="newCycP" required value="50000" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums">
              </div>
              <div>
                <label class="block font-bold text-[#202C24] mb-1">${I18n.t('common.interest')} (₹) *</label>
                <input type="number" id="newCycI" required value="5000" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums">
              </div>
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">${I18n.t('admin.cycleTenure')} (${I18n.t('client.weeks')}) *</label>
              <input type="number" id="newCycW" required value="30" class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs tabular-nums">
            </div>
            <div>
              <label class="block font-bold text-[#202C24] mb-1">Description</label>
              <textarea id="newCycDesc" rows="2" placeholder="Target borrower profile and purpose..." class="w-full bg-[#E8EFE5]/70 border border-[#B6C9B2] rounded-xl p-2.5 text-xs">Enhanced credit for motorized fishing boat maintenance and retail shops.</textarea>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button type="button" onclick="document.getElementById('addCycleModalBackdrop').remove()" class="px-4 py-2 border rounded-xl text-[#496B50]">${I18n.t('common.cancel')}</button>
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

  submitNewCycle(event) {
    event.preventDefault();
    const name = document.getElementById('newCycName').value;
    const principal = document.getElementById('newCycP').value;
    const interest = document.getElementById('newCycI').value;
    const tenureWeeks = document.getElementById('newCycW').value;
    const description = document.getElementById('newCycDesc').value;

    try {
      store.addLoanCycle({ name, principal, interest, tenureWeeks, description });
      document.getElementById('addCycleModalBackdrop').remove();
      this.render();
      alert(`Loan Cycle "${name}" created successfully!`);
    } catch (e) {
      alert("Error: " + e.message);
    }
  }
};
