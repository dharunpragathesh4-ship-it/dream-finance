// Dream Finance System - Administrator Management Portal

const AdminPortal = {
  activeTab: 'overview', // 'overview' | 'approvals' | 'agents' | 'sectors' | 'cycles' | 'reports' | 'audit'

  setTab(tab) {
    this.activeTab = tab;
    this.render();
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
      { id: 'cycles', label: I18n.t('admin.tabCycles') },
      { id: 'audit', label: I18n.t('admin.tabAudit') }
    ];

    const tabsHtml = `
      <div class="flex flex-wrap gap-2 mb-6 border-b border-[#B6C9B2] pb-3">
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
    else if (this.activeTab === 'audit') contentHtml = this.renderAuditLog();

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
        <div class="bg-white rounded-[20px] border border-[#B6C9B2] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E8EFE5]">
          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.totalActiveLoans')}</div>
            <p class="text-2xl font-semibold text-[#202C24] tabular-nums mt-1.5">${activeLoans.length} Loans</p>
            <p class="text-xs text-[#496B50] tabular-nums mt-1">${I18n.t('admin.disbursedCapital')}: ₹${totalDisbursed.toLocaleString('en-IN')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.totalCollectionsToDate')}</div>
            <p class="text-2xl font-semibold text-[#202C24] tabular-nums mt-1.5">₹${summary.totalCollected.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#496B50] tabular-nums mt-1">${I18n.t('common.principal')}: ₹${summary.totalPrincipal.toLocaleString('en-IN')} · ${I18n.t('common.interest')}: ₹${summary.totalInterest.toLocaleString('en-IN')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.outstandingPrincipal')}</div>
            <p class="text-2xl font-semibold text-[#202C24] tabular-nums mt-1.5">₹${summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#496B50] tabular-nums mt-1">${I18n.t('admin.recoverablePortfolio')}</p>
          </div>

          <div class="p-5">
            <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">${I18n.t('admin.outstandingInterest')}</div>
            <p class="text-2xl font-semibold text-[#202C24] tabular-nums mt-1.5">₹${summary.totalOutstandingInterest.toLocaleString('en-IN')}</p>
            <p class="text-xs text-[#496B50] tabular-nums mt-1">${I18n.t('admin.totalDue')}: ₹${summary.grandTotalOutstanding.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <!-- Cash Flow & Capacity Highlight -->
        <div class="bg-[#202C24] text-white rounded-[12px] p-6 md:p-8 border border-[#496B50]/40">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="max-w-xl">
              <h3 class="text-xl font-bold text-white">${I18n.t('admin.recycleCapacity')}</h3>
              <p class="text-sm text-[#B6C9B2] tabular-nums mt-1 font-medium">
                ₹${summary.totalPrincipal.toLocaleString('en-IN')}
              </p>
            </div>

            <div class="flex items-center gap-3">
              <div class="bg-white/10 px-5 py-3 rounded-[12px] border border-white/10 text-center">
                <span class="text-[10px] text-[#B6C9B2] uppercase font-semibold">Cycle A (₹10.5k)</span>
                <p class="text-2xl font-semibold text-[#B6C9B2] tabular-nums">${Math.floor(summary.totalPrincipal / 10500)} Loans</p>
              </div>
              <div class="bg-white/10 px-5 py-3 rounded-[12px] border border-white/10 text-center">
                <span class="text-[10px] text-[#B6C9B2] uppercase font-semibold">Cycle B (₹25k)</span>
                <p class="text-2xl font-semibold text-[#B6C9B2] tabular-nums">${Math.floor(summary.totalPrincipal / 25000)} Loans</p>
              </div>
            </div>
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
                <div class="px-6 py-5 border-b border-[#E8EFE5] flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div class="flex flex-wrap items-center gap-2.5">
                      <h4 class="text-lg font-semibold text-[#202C24]">${req.clientName}</h4>
                      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E8EFE5] text-[#496B50] tabular-nums">
                        ${req.cycleName.replace(/\s*\([^)]*\)/g, '')} · ₹${Number(req.principal).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p class="text-xs text-[#496B50] tabular-nums mt-1">
                      ${req.id} · Agent: ${req.agentName} · Centre: ${req.sectorName}
                    </p>
                  </div>

                  <div class="text-left sm:text-right">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">Credit Score</div>
                    <div class="flex sm:justify-end items-baseline gap-2 mt-0.5">
                      <span class="text-xl font-semibold text-[#202C24] tabular-nums">${req.checklist?.creditScore || 780} / 900</span>
                      <span class="text-xs font-medium text-[#496B50]">${req.checklist?.riskRating || 'Low Risk (Grade A)'}</span>
                    </div>
                  </div>
                </div>

                <!-- Verification Details -->
                <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E8EFE5]">
                  
                  <!-- Field Checklist -->
                  <div class="p-5 space-y-2.5">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">
                      ${I18n.t('agent.step1Title').replace(/^Step\s*\d+:\s*/i, '')}
                    </div>
                    <dl class="space-y-1.5 text-xs">
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">Residence</dt>
                        <dd class="text-[#202C24] font-medium text-right">${req.checklist?.residenceStability || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">House</dt>
                        <dd class="text-[#202C24] font-medium text-right">${req.checklist?.houseOwnership || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">Income</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums text-right">${req.checklist?.householdIncome || '₹16,000/mo'}</dd>
                      </div>
                      <div class="pt-1">
                        <dt class="text-[#496B50]">References</dt>
                        <dd class="text-[#202C24] font-medium mt-0.5">${req.checklist?.communityReferences || 'Community verified'}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- Online KYC -->
                  <div class="p-5 space-y-2.5">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">
                      ${I18n.t('agent.step2Title').replace(/^Step\s*\d+:\s*/i, '')}
                    </div>
                    <dl class="space-y-1.5 text-xs">
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">Aadhaar</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums">${req.kycVerification?.aadhaarNumber || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">Ration Card</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums">${req.kycVerification?.rationCardNumber || 'Verified'}</dd>
                      </div>
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">Status</dt>
                        <dd class="text-[#496B50] font-semibold">Verified Online</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- In-person Visit -->
                  <div class="p-5 space-y-2.5">
                    <div class="text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50]">
                      ${I18n.t('agent.step3Title').replace(/^Step\s*\d+:\s*/i, '')}
                    </div>
                    <dl class="space-y-1.5 text-xs">
                      <div class="flex justify-between gap-3">
                        <dt class="text-[#496B50] shrink-0">${I18n.t('common.date')}</dt>
                        <dd class="text-[#202C24] font-medium tabular-nums">${req.inPersonVisit?.visitDate || '2026-11-24'}</dd>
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

  // 3. Weekly & Monthly Reports (FR-19, FR-20, FR-21, FR-22, Section 3.3)
  renderReports() {
    const weeklyData = store.getWeeklyFinancialReport();
    const summary = weeklyData.summary;

    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.reportsTitle')}</h3>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="AdminPortal.exportReportsCSV()" class="px-3.5 py-2 bg-[#202C24] text-white text-xs font-bold rounded-xl flex items-center gap-1.5">
              <span>${I18n.t('admin.exportCsv')}</span>
            </button>
            <button onclick="window.print()" class="px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs font-semibold rounded-xl flex items-center gap-1.5">
              <span>${I18n.t('admin.printReport')}</span>
            </button>
          </div>
        </div>

        <!-- Metric Summary Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div class="bg-[#202C24] text-white p-5 rounded-[12px]">
            <span class="text-[#B6C9B2] uppercase tracking-wider text-[10px] font-bold">${I18n.t('admin.totalPrincipalInflow')}</span>
            <p class="text-2xl font-semibold tabular-nums mt-1 text-white">₹${summary.totalPrincipal.toLocaleString('en-IN')}</p>
            <p class="text-[11px] text-[#B6C9B2] mt-1">${I18n.t('admin.cashFlowDesc')}</p>
          </div>

          <div class="bg-[#202C24] text-white p-5 rounded-[12px]">
            <span class="text-[#B6C9B2] uppercase tracking-wider text-[10px] font-bold">${I18n.t('admin.totalInterestInflow')}</span>
            <p class="text-2xl font-semibold tabular-nums mt-1 text-[#B6C9B2]">₹${summary.totalInterest.toLocaleString('en-IN')}</p>
            <p class="text-[11px] text-[#B6C9B2] mt-1">Net micro-finance interest profit margin</p>
          </div>

          <div class="bg-[#202C24] text-white p-5 rounded-[12px]">
            <span class="text-[#496B50] uppercase tracking-wider text-[10px] font-bold">${I18n.t('admin.netCashInflow')}</span>
            <p class="text-2xl font-semibold tabular-nums mt-1 text-[#B6C9B2]">₹${summary.totalCollected.toLocaleString('en-IN')}</p>
            <p class="text-[11px] text-[#496B50] mt-1">Field collections recorded to date</p>
          </div>
        </div>

        <!-- Detailed Table -->
        <div class="bg-white rounded-[12px] p-6 border border-[#B6C9B2]">
          <h4 class="text-sm font-bold text-[#202C24] mb-4">${I18n.t('admin.cycleBreakdownTable')}</h4>
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead>
                <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                  <th class="py-3 px-3">${I18n.t('receipt.cycle')}</th>
                  <th class="py-3 px-3">Principal Size</th>
                  <th class="py-3 px-3">${I18n.t('admin.activeBorrowers')}</th>
                  <th class="py-3 px-3">${I18n.t('client.paidCapital')}</th>
                  <th class="py-3 px-3">${I18n.t('client.paidInterest')}</th>
                  <th class="py-3 px-3">${I18n.t('admin.totalCollectionsToDate')}</th>
                  <th class="py-3 px-3">${I18n.t('client.outstandingPrincipal')}</th>
                  <th class="py-3 px-3">${I18n.t('client.outstandingInterest')}</th>
                  <th class="py-3 px-3">${I18n.t('client.totalRemaining')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                ${weeklyData.cyclesData.map(c => `
                  <tr class="">
                    <td class="py-3 px-3 font-bold text-[#202C24]">${c.cycleName.replace(/\s*\([^)]*\)/g, '')}</td>
                    <td class="py-3 px-3 tabular-nums">₹${c.principalAmount}</td>
                    <td class="py-3 px-3 font-bold">${c.activeClients}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#496B50]">₹${c.principalCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#496B50]">₹${c.interestCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#202C24]">₹${c.totalEmiCollected.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#202C24]">₹${c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#B93822]">₹${c.outstandingInterest.toLocaleString('en-IN')}</td>
                    <td class="py-3 px-3 tabular-nums font-bold text-[#B93822]">₹${c.totalOutstanding.toLocaleString('en-IN')}</td>
                  </tr>
                `).join('')}
                <tr class="bg-[#E8EFE5]/70 font-bold border-t-2 border-[#B6C9B2]">
                  <td class="py-3 px-3 text-[#202C24]">${I18n.t('common.total')}</td>
                  <td class="py-3 px-3">-</td>
                  <td class="py-3 px-3">${store.state.loans.filter(l => l.status === 'Active').length}</td>
                  <td class="py-3 px-3 tabular-nums text-[#496B50]">₹${summary.totalPrincipal.toLocaleString('en-IN')}</td>
                  <td class="py-3 px-3 tabular-nums text-[#496B50]">₹${summary.totalInterest.toLocaleString('en-IN')}</td>
                  <td class="py-3 px-3 tabular-nums text-[#202C24]">₹${summary.totalCollected.toLocaleString('en-IN')}</td>
                  <td class="py-3 px-3 tabular-nums text-[#202C24]">₹${summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td class="py-3 px-3 tabular-nums text-[#B93822]">₹${summary.totalOutstandingInterest.toLocaleString('en-IN')}</td>
                  <td class="py-3 px-3 tabular-nums text-[#202C24]">₹${summary.grandTotalOutstanding.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;
  },

  exportReportsCSV() {
    const weeklyData = store.getWeeklyFinancialReport();
    let csv = "Cycle Name,Ticket Size,Active Borrowers,Principal Collected,Interest Collected,Total EMI Collected,Outstanding Principal,Outstanding Interest,Total Outstanding\n";
    weeklyData.cyclesData.forEach(c => {
      csv += `"${c.cycleName}",${c.principalAmount},${c.activeClients},${c.principalCollected},${c.interestCollected},${c.totalEmiCollected},${c.outstandingPrincipal},${c.outstandingInterest},${c.totalOutstanding}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `DreamFinance_Financial_Report_${new Date().toISOString().substring(0, 10)}.csv`;
    link.click();
  },

  // 4. Collection Agents Management (FR-15, FR-16)
  renderAgents() {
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

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${store.state.agents.map(agent => {
            const isActive = agent.status === 'Active';
            return `
              <div class="bg-white rounded-[12px] p-5 border ${isActive ? 'border-[#B6C9B2]' : 'border-[#B6C9B2] bg-[#E8EFE5]/50'} flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between mb-3">
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${isActive ? 'bg-[#E8EFE5] text-[#496B50]' : 'bg-[#F28B7A]/15 text-[#B93822]'}">
                      ${isActive ? I18n.t('common.active') : I18n.t('common.inactive')}
                    </span>
                    <span class="tabular-nums text-xs text-[#496B50]">${agent.id}</span>
                  </div>

                  <div class="flex items-start gap-3">
                    <div class="w-10 h-10 rounded-full bg-[#E8EFE5] text-[#496B50] flex items-center justify-center font-bold text-sm shrink-0">${agent.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                    <div>
                      <h4 class="text-base font-bold text-[#202C24]">${agent.name}</h4>
                      <p class="text-xs text-[#496B50] tabular-nums">${agent.mobile}</p>
                      <p class="text-xs text-[#496B50]">${agent.email}</p>
                    </div>
                  </div>

                  <div class="mt-4 p-3 bg-[#E8EFE5]/70 rounded-xl border border-[#E8EFE5] text-xs space-y-1">
                    <p class="text-[#496B50]">${I18n.t('admin.assignedSectors')}: <strong class="text-[#202C24]">${agent.assignedSectors.length > 0 ? agent.assignedSectors.join(', ') : 'None'}</strong></p>
                    <p class="text-[#496B50]">${I18n.t('admin.lifetimeCollections')}: <strong class="tabular-nums text-[#496B50]">₹${agent.totalCollections?.toLocaleString('en-IN') || 0}</strong></p>
                    ${!isActive ? `<p class="text-[10px] text-[#B93822] italic mt-1">${agent.deactivatedReason}</p>` : ''}
                  </div>
                </div>

                <div class="mt-5 pt-3 border-t border-[#E8EFE5] flex justify-end">
                  <button onclick="AdminPortal.toggleAgentStatus('${agent.id}')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${isActive ? 'border-[#F28B7A]/40 text-[#B93822]' : 'border-[#B6C9B2] text-[#496B50]'}">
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
            <div class="bg-white rounded-[12px] p-6 border border-[#B6C9B2] flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <span class="px-3 py-1 bg-[#E8EFE5] text-[#202C24] font-bold rounded-full text-xs uppercase tracking-wider">
                    ${cycle.id}
                  </span>
                  <span class="text-xs text-[#496B50] font-semibold">${cycle.tenureWeeks} ${I18n.t('client.weeks')}</span>
                </div>

                <h4 class="text-xl font-semibold text-[#202C24]">${cycle.name}</h4>
                <p class="text-xs text-[#496B50] mt-1">${cycle.description}</p>

                <div class="grid grid-cols-2 gap-3 mt-5 p-4 bg-[#E8EFE5]/70 rounded-[12px] border border-[#E8EFE5] text-xs">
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

              <div class="mt-5 pt-3 border-t border-[#E8EFE5] flex items-center justify-between text-xs text-[#496B50]">
                <span>Principal/Wk: ₹${cycle.principalPerWeek}</span>
                <span>Interest/Wk: ₹${cycle.interestPerWeek}</span>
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
  },

  // 7. Audit Log (FR-R6)
  renderAuditLog() {
    return `
      <div class="bg-white rounded-[12px] p-6 md:p-8 border border-[#B6C9B2]">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-lg font-bold text-[#202C24]">${I18n.t('admin.auditTitle')}</h3>
          </div>
          <span class="text-xs text-[#496B50] tabular-nums">${store.state.auditLog.length} Records</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                <th class="py-3 px-3">${I18n.t('admin.thTimestamp')}</th>
                <th class="py-3 px-3">User</th>
                <th class="py-3 px-3">${I18n.t('admin.thAction')}</th>
                <th class="py-3 px-3">Entity</th>
                <th class="py-3 px-3">${I18n.t('admin.thDetails')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 font-medium">
              ${store.state.auditLog.map(entry => `
                <tr class="">
                  <td class="py-3 px-3 text-[#496B50] tabular-nums text-[11px] whitespace-nowrap">${entry.timestamp}</td>
                  <td class="py-3 px-3 font-semibold text-[#202C24]">${entry.user}</td>
                  <td class="py-3 px-3">
                    <span class="px-2 py-0.5 rounded text-[10px] tabular-nums font-bold ${
                      entry.action.includes('COLLECTION') ? 'bg-[#E8EFE5] text-[#496B50]' :
                      entry.action.includes('APPROVED') ? 'bg-[#E8EFE5] text-[#202C24]' :
                      entry.action.includes('REJECTED') ? 'bg-[#F28B7A]/15 text-[#B93822]' :
                      entry.action.includes('AGENT') ? 'bg-[#E8EFE5] text-[#202C24]' :
                      'bg-[#E8EFE5] text-[#202C24]'
                    }">
                      ${entry.action}
                    </span>
                  </td>
                  <td class="py-3 px-3 tabular-nums text-[#202C24] text-[11px]">${entry.entity}</td>
                  <td class="py-3 px-3 text-[#496B50] text-[11px]">${entry.details}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};
