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
    window.scrollTo(0, 0);
  },

  updateHeaderTabs() {
    const activeBtn = document.getElementById('headerTab_active');
    const closedBtn = document.getElementById('headerTab_closed');
    const activeCls = 'min-h-[38px] px-2 py-1.5 text-xs font-bold text-[#202C24] underline underline-offset-4 decoration-2 decoration-[#496B50] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center';
    const inactiveCls = 'min-h-[38px] px-2 py-1.5 text-xs font-medium text-[#496B50] hover:text-[#202C24] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center';
    if (activeBtn) {
      activeBtn.className = this.activeSubTab === 'active' ? activeCls : inactiveCls;
      activeBtn.setAttribute('aria-pressed', String(this.activeSubTab === 'active'));
    }
    if (closedBtn) {
      closedBtn.className = this.activeSubTab === 'closed' ? activeCls : inactiveCls;
      closedBtn.setAttribute('aria-pressed', String(this.activeSubTab === 'closed'));
    }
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

  formatShortYearDate(dateStr) {
    if (!dateStr) return '';
    const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = parseInt(match[3], 10);
    const month = months[parseInt(match[2], 10) - 1] || match[2];
    return `${day} ${month} ${match[1].slice(-2)}`;
  },

  formatCurrency(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  },

  getDueStatusBadge(dueDateStr) {
    const match = String(dueDateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return { text: I18n.t('client.onTrack'), variant: 'success' };
    const due = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((due - today) / 86400000);
    if (diffDays < 0) {
      return {
        text: `Overdue since ${this.formatShortYearDate(dueDateStr)}`,
        variant: 'danger'
      };
    }
    if (diffDays <= 7) {
      const unit = diffDays === 1 ? I18n.t('client.daySingular') : I18n.t('client.dayPlural');
      return {
        text: `${I18n.t('client.dueIn')} ${diffDays} ${unit}`,
        variant: 'warning'
      };
    }
    return { text: I18n.t('client.onTrack'), variant: 'success' };
  },

  animateProgressRing(targetPct, circumference, targetOffset) {
    const fillEl = document.getElementById('loanRingFill');
    const pctEl = document.getElementById('loanRingPct');
    if (!fillEl || !pctEl) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fillEl.style.strokeDashoffset = targetOffset.toFixed(2);
      pctEl.textContent = `${targetPct}%`;
      return;
    }

    const duration = 2200;
    let lastVal = -1;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const startTime = performance.now();
        fillEl.style.strokeDashoffset = targetOffset.toFixed(2);
        const tick = (now) => {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 2.6);
          const current = Math.round(targetPct * eased);
          if (current !== lastVal) {
            lastVal = current;
            pctEl.textContent = `${current}%`;
          }
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            pctEl.textContent = `${targetPct}%`;
          }
        };
        requestAnimationFrame(tick);
      });
    });
  },

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    this.updateHeaderTabs();

    const client = store.state.clients.find(c => c.id === this.currentClientId) || store.state.clients[0];
    const activeLoan = store.state.loans.find(l => l.id === client.activeLoanId && l.status === 'Active');
    const closedLoans = store.state.loans.filter(l => l.clientId === client.id && l.status === 'Closed');
    const sector = store.state.sectors.find(s => s.id === client.sectorId) || { name: 'Pamban' };

    // Active Loan Dashboard Card
    let loanDashboardHtml = '';
    if (activeLoan) {
      const completionPct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
      const dueStatus = this.getDueStatusBadge(activeLoan.nextCollectionDate);
      const cycleTitle = activeLoan.cycleName.replace(' (Micro-Support)', '');
      const ringRadius = 48;
      const ringCircumference = 2 * Math.PI * ringRadius;
      const ringOffset = ringCircumference * (1 - completionPct / 100);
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
        <!-- Main Loan Card (70%) + Circular Paid Progress Box (30%) -->
        <div class="loan-dashboard-grid">
          <section class="loan-card" aria-label="Loan details">
            <div class="loan-card-header">
              <div>
                <div class="loan-card-title-row">
                  <h2 class="loan-card-title loan-card-nums" style="color: var(--sage-soft);">${I18n.t('common.principal')}: <strong style="color: var(--white); font-weight: 600;">${this.formatCurrency(activeLoan.principal)}</strong><span class="ml-2.5">(${cycleTitle})</span></h2>
                </div>
              </div>

              <div class="loan-card-emi">
                <p class="loan-card-emi-label">${I18n.t('client.amountDue')}</p>
                <p class="loan-card-emi-amount loan-card-nums">${this.formatCurrency(activeLoan.weeklyEmi)}</p>
              </div>
            </div>

            <div class="loan-card-timeline">
              <div class="loan-card-progress-row">
                <span class="loan-card-emi-label loan-card-nums">${I18n.t('client.tenure')}: <strong class="text-white font-semibold">${activeLoan.tenureWeeks} ${I18n.t('client.weeks')}</strong></span>
              </div>
            </div>

            <div class="loan-card-stats">
              <div class="loan-card-stat">
                <p class="loan-card-stat-label">${I18n.t('client.outstandingPrincipal')}</p>
                <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.outstandingPrincipal)}</p>
                <p class="loan-card-stat-caption loan-card-nums">${I18n.t('client.paidCapital')} ${this.formatCurrency(activeLoan.principal - activeLoan.outstandingPrincipal)}</p>
              </div>

              <div class="loan-card-stat">
                <p class="loan-card-stat-label">${I18n.t('client.outstandingInterest')}</p>
                <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.outstandingInterest)}</p>
                <p class="loan-card-stat-caption loan-card-nums">${I18n.t('client.paidInterest')} ${this.formatCurrency(activeLoan.interest - activeLoan.outstandingInterest)}</p>
              </div>

              <div class="loan-card-stat loan-card-stat--focus">
                <p class="loan-card-stat-label">${I18n.t('client.totalRemaining')}</p>
                <p class="loan-card-stat-value loan-card-nums">${this.formatCurrency(activeLoan.totalOutstanding)}</p>
                <p class="loan-card-stat-caption loan-card-nums">${I18n.t('client.totalCollected')} ${this.formatCurrency(activeLoan.totalPaidAmount)}</p>
              </div>
            </div>
          </section>

          <aside class="loan-progress-card" aria-label="Loan repayment percentage">
            <div class="loan-ring-wrap">
              <svg class="loan-ring-svg" viewBox="0 0 120 120" role="img" aria-label="${completionPct}% of loan paid">
                <circle class="loan-ring-track" cx="60" cy="60" r="${ringRadius}"></circle>
                <circle
                  id="loanRingFill"
                  class="loan-ring-fill"
                  cx="60"
                  cy="60"
                  r="${ringRadius}"
                  stroke-dasharray="${ringCircumference.toFixed(2)}"
                  stroke-dashoffset="${ringCircumference.toFixed(2)}"
                  transform="rotate(-90 60 60)"
                ></circle>
              </svg>
              <div class="loan-ring-center">
                <span id="loanRingPct" class="loan-ring-pct">0%</span>
                <span class="loan-ring-sub">${I18n.t('client.statusPaid')}</span>
              </div>
            </div>
            <div class="flex flex-col items-start gap-1.5 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-[#496B50] tabular-nums">
              <span>${I18n.t('client.thDueDate')}: <strong class="text-[#202C24] font-semibold">${this.formatLongDate(activeLoan.nextCollectionDate)}</strong></span>
              <span>Paid weeks: <strong class="text-[#202C24] font-semibold">${activeLoan.totalPaidWeeks}</strong></span>
              <span>Remaining weeks: <strong class="text-[#202C24] font-semibold">${activeLoan.tenureWeeks - activeLoan.totalPaidWeeks}</strong></span>
              <span class="loan-status-badge loan-status-badge--${dueStatus.variant} mt-0.5">${dueStatus.text}</span>
            </div>
          </aside>
        </div>

        <!-- Weekly EMI Schedule Section -->
        <div id="emiScheduleSection" class="scroll-mt-20 bg-white rounded-[12px] p-4 md:p-6 border border-[#B6C9B2] mb-8 w-full">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 class="text-base font-semibold text-[#202C24]">${I18n.t('client.scheduleTitle')}</h3>
            </div>
          </div>

          <!-- Schedule Table -->
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs tabular-nums">
              <thead>
                <tr class="bg-[#E8EFE5] text-[#202C24] uppercase text-[11px] tracking-wider">
                  <th scope="col" class="py-2.5 px-2.5 font-semibold rounded-l-[12px]">${I18n.t('client.thInstalment')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold">${I18n.t('client.thDueDate')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold text-right">${I18n.t('client.thPrincipal')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold text-right">${I18n.t('client.thInterest')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold text-right">${I18n.t('client.thWeeklyEmi')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold">${I18n.t('client.thPaymentInfo')}</th>
                  <th scope="col" class="py-2.5 px-2.5 font-semibold whitespace-nowrap rounded-r-[12px]">${I18n.t('client.thReceipt')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5] font-medium">
                ${activeLoan.schedule.map(inst => {
                  let actionBtn = '';

                  if (inst.status === 'Paid') {
                    actionBtn = `
                      <button type="button" onclick="ReceiptComponent.showReceipt('${inst.receiptNo}')" class="px-2.5 py-1 bg-[#E8EFE5] hover:bg-[#B6C9B2]/60 text-[#202C24] rounded-[8px] text-[11px] font-semibold transition-colors border border-[#B6C9B2] inline-flex items-center whitespace-nowrap">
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
                      <td class="py-2 px-2.5 font-semibold text-[#202C24]">W${inst.week}</td>
                      <td class="py-2 px-2.5 font-bold text-[#202C24] whitespace-nowrap">${this.formatDate(inst.dueDate)}</td>
                      <td class="py-2 px-2.5 text-[#496B50] text-right whitespace-nowrap">${this.formatCurrency(inst.principal)}</td>
                      <td class="py-2 px-2.5 text-[#496B50] text-right whitespace-nowrap">${this.formatCurrency(inst.interest)}</td>
                      <td class="py-2 px-2.5 font-semibold text-[#202C24] text-right whitespace-nowrap">${this.formatCurrency(inst.emi)}</td>
                      <td class="py-2 px-2.5 text-[11px] text-[#496B50]">
                        ${inst.status === 'Paid' ? `
                          <div class="text-[#202C24] font-medium">${inst.mode}</div>
                          <div class="text-[#496B50]">${this.formatDate(inst.paidDate)}</div>
                        ` : (inst.status === 'Missed' ? `
                          <span class="text-[#202C24]">${inst.missedReason || 'Delayed'}</span>
                        ` : (inst.status === 'Due Today' ? `
                          <span class="px-2 py-0.5 bg-[#E8EFE5] text-[#202C24] border border-[#B6C9B2] rounded font-semibold text-[11px] whitespace-nowrap">${I18n.t('client.statusDueToday')}</span>
                        ` : `Pending`))}
                      </td>
                      <td class="py-2 px-2.5 whitespace-nowrap">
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
        <div class="bg-white rounded-lg p-8 text-center border border-[#B6C9B2] mb-8">
          <div class="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-3"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg></div>
          <h3 class="text-base font-semibold text-[#202C24]">${I18n.t('client.noActiveLoan')}</h3>
          <p class="text-xs text-[#496B50] max-w-md mx-auto mt-1">
            ${I18n.t('client.noActiveLoanDesc')}
          </p>
        </div>
      `;
    }

    const totalSettledCapital = closedLoans.reduce((sum, l) => sum + l.principal, 0);
    const closedSummaryHtml = `
      <!-- Summary Banner for Closed Loans -->
      <section class="loan-card" aria-label="Closed loans summary">
        <div class="loan-card-header" style="margin-bottom: 0;">
          <div>
            <div class="loan-card-title-row">
              <h3 class="loan-card-title">${I18n.t('client.closedBannerTitle')}</h3>
            </div>
          </div>

          <div class="flex items-center gap-6 shrink-0">
            <div class="text-right">
              <p class="loan-card-emi-label">${I18n.t('client.settledAccounts')}</p>
              <p class="loan-card-stat-value loan-card-nums" style="margin: 2px 0 0;">${closedLoans.length} ${closedLoans.length === 1 ? 'Loan' : 'Loans'}</p>
            </div>
            <div class="text-right pl-6" style="border-left: 1px solid var(--surface-border);">
              <p class="loan-card-emi-label">${I18n.t('client.repaidCapital')}</p>
              <p class="loan-card-stat-value loan-card-nums" style="margin: 2px 0 0; color: var(--white);">${this.formatCurrency(totalSettledCapital)}</p>
            </div>
          </div>
        </div>
      </section>
    `;

    // Comprehensive Closed Loans List (FR-04, FR-R5)
    const closedLoansListHtml = `
      <div class="space-y-6">
        <!-- List of Closed Loans -->
        ${closedLoans.length > 0 ? `
          <div class="space-y-4">
            ${closedLoans.map(cl => {
              const clSector = store.state.sectors.find(s => s.id === cl.sectorId);
              const clSectorName = clSector ? clSector.name : cl.sectorId;
              return `
              <div class="bg-white rounded-[12px] p-5 md:p-6 border border-[#B6C9B2] transition-colors">
                <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8EFE5]">
                  <div>
                    <div class="flex items-center gap-2">
                      <h4 class="text-xl font-semibold text-[#202C24]">${cl.cycleName.replace(' (Micro-Support)', '')}</h4>
                    </div>
                    <p class="flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-wider font-medium text-[#496B50] tabular-nums mt-1.5">
                      <span>${I18n.t('client.disbursedOn')} <strong class="text-[#202C24] font-bold">${this.formatLongDate(cl.disbursedDate)}</strong></span>
                      <span>Closed <strong class="text-[#202C24] font-bold">${cl.closureDate ? this.formatLongDate(cl.closureDate) : 'Settled'}</strong></span>
                    </p>
                  </div>
                </div>

                <!-- Financial Particulars Grid -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 my-4 py-3 border-b border-[#E8EFE5] text-xs tabular-nums">
                  <div>
                    <span class="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">${I18n.t('client.totalPrincipalRepaid')}</span>
                    <p class="text-base font-semibold text-[#202C24] mt-1">${this.formatCurrency(cl.principal)}</p>
                  </div>
                  <div>
                    <span class="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">${I18n.t('client.totalInterestPaid')}</span>
                    <p class="text-base font-semibold text-[#202C24] mt-1">${this.formatCurrency(cl.interest)}</p>
                  </div>
                  <div>
                    <span class="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">${I18n.t('client.totalSettledAmount')}</span>
                    <p class="text-base font-semibold text-[#202C24] mt-1">${this.formatCurrency(cl.totalRepayable)}</p>
                  </div>
                  <div>
                    <span class="text-[#496B50] text-[11px] uppercase tracking-wider font-medium">${I18n.t('client.tenureCompleted')}</span>
                    <p class="text-base font-semibold text-[#202C24] mt-1">${cl.tenureWeeks} of ${cl.tenureWeeks} ${I18n.t('client.weeks')}</p>
                  </div>
                </div>

                <!-- Actions -->
                <div class="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div class="text-[11px] uppercase tracking-wider font-medium text-[#496B50]">
                    ${I18n.t('common.sector')}: <strong class="text-[#202C24] font-semibold">${clSectorName}</strong>
                  </div>

                  <div class="flex items-center gap-2">
                    <button type="button" onclick="ClientPortal.showClosedLoanLedger('${cl.id}')" class="px-3.5 py-2 bg-[#E8EFE5] hover:bg-[#B6C9B2]/60 text-[#202C24] font-semibold rounded-[8px] border border-[#B6C9B2] flex items-center gap-1.5 transition-colors">
                      <span>${I18n.t('client.viewLedger')} (${cl.tenureWeeks} ${I18n.t('client.weeks')})</span>
                    </button>
                  </div>
                </div>
              </div>
            `;
            }).join('')}
          </div>
        ` : `
          <div class="bg-white rounded-lg p-12 text-center border border-[#B6C9B2] text-[#496B50] text-xs">
            <div class="w-12 h-12 bg-[#E8EFE5] text-[#496B50] rounded-full flex items-center justify-center mx-auto mb-2"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg></div>
            <p class="font-semibold text-[#202C24] text-sm">${I18n.t('client.noClosedLoans')}</p>
            <p class="mt-1 max-w-sm mx-auto">
              ${I18n.t('client.noClosedLoansDesc')}
            </p>
          </div>
        `}

      </div>
    `;

    const borrowerCardHtml = `
      <!-- Borrower Profile Reference -->
      <div class="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-[12px] border border-[#B6C9B2]">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-[12px] bg-[#E8EFE5] text-[#202C24] flex items-center justify-center font-semibold text-sm shrink-0 border border-[#B6C9B2]">${client.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
          <div>
            <h2 class="text-base font-semibold text-[#202C24]">${client.name}</h2>
            <p class="text-xs text-[#496B50] tabular-nums">Customer ID: <strong class="text-[#202C24] font-medium">${client.id}</strong> · ${I18n.t('common.sector')}: <strong class="text-[#202C24] font-medium">${sector.name}</strong></p>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-6">
        ${this.activeSubTab === 'active'
          ? `${borrowerCardHtml}${loanDashboardHtml}`
          : `${closedSummaryHtml}${borrowerCardHtml}${closedLoansListHtml}`
        }
      </div>
    `;

    if (this.activeSubTab === 'active' && activeLoan) {
      const pct = Math.round((activeLoan.totalPaidWeeks / activeLoan.tenureWeeks) * 100);
      const circ = 2 * Math.PI * 48;
      this.animateProgressRing(pct, circ, circ * (1 - pct / 100));
    }
  },

  // View full repayment ledger for a previously closed loan
  showClosedLoanLedger(loanId) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return alert("Loan not found");

    const modalHtml = `
      <div id="closedLedgerModalBackdrop" role="dialog" aria-modal="true" aria-labelledby="closedLedgerModalTitle" onclick="if(event.target===this)this.remove()" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full border border-[#B6C9B2] overflow-hidden my-8">
          
          <div class="bg-[#202C24] text-white px-6 py-4 flex items-center justify-between border-b border-[#496B50]/40">
            <div>
              <div class="flex items-center gap-2">
                <h3 id="closedLedgerModalTitle" class="text-base font-semibold">${I18n.t('client.ledgerModalTitle')}</h3>
              </div>
              <p class="flex flex-wrap items-center gap-3 text-xs text-[#B6C9B2] tabular-nums mt-0.5">
                <span>${loan.id}</span>
                <span>${loan.cycleName.replace(' (Micro-Support)', '')}</span>
                <span>${loan.clientName}</span>
              </p>
            </div>
            <button type="button" aria-label="${I18n.t('common.close')}" onclick="document.getElementById('closedLedgerModalBackdrop').remove()" class="text-[#B6C9B2] hover:text-white text-lg px-2 py-1 rounded">✕</button>
          </div>

          <div class="p-6 overflow-y-auto max-h-[70vh] text-xs tabular-nums">
            <div class="grid grid-cols-3 gap-4 p-4 bg-[#E8EFE5] rounded-lg border border-[#B6C9B2] mb-5">
              <div>
                <span class="text-[#496B50] font-medium">${I18n.t('client.paidCapital')}:</span>
                <p class="text-lg font-semibold text-[#202C24] mt-0.5">${this.formatCurrency(loan.principal)}</p>
              </div>
              <div>
                <span class="text-[#496B50] font-medium">${I18n.t('client.paidInterest')}:</span>
                <p class="text-lg font-semibold text-[#202C24] mt-0.5">${this.formatCurrency(loan.interest)}</p>
              </div>
              <div>
                <span class="text-[#496B50] font-medium">${I18n.t('client.totalSettledAmount')}</span>
                <p class="text-lg font-semibold text-[#202C24] mt-0.5">${this.formatCurrency(loan.totalRepayable)}</p>
              </div>
            </div>

            <table class="w-full text-left text-xs tabular-nums">
              <thead>
                <tr class="bg-[#E8EFE5] text-[#202C24] uppercase text-[10px] tracking-wider border-b border-[#B6C9B2]">
                  <th scope="col" class="py-2.5 px-3 font-semibold">#</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('client.thDueDate')}</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold text-right">${I18n.t('client.thWeeklyEmi')}</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold text-right">${I18n.t('client.thPrincipal')}</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold text-right">${I18n.t('client.thInterest')}</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('client.thPaymentInfo')}</th>
                  <th scope="col" class="py-2.5 px-3 font-semibold">${I18n.t('common.status')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E8EFE5] font-medium">
                ${loan.schedule.map(inst => `
                  <tr class="hover:bg-[#E8EFE5]/40">
                    <td class="py-2 px-3 font-semibold text-[#202C24]">W${inst.week}</td>
                    <td class="py-2 px-3 text-[#496B50]">${this.formatDate(inst.dueDate)}</td>
                    <td class="py-2 px-3 font-semibold text-[#202C24] text-right">${this.formatCurrency(inst.emi)}</td>
                    <td class="py-2 px-3 text-[#496B50] text-right">${this.formatCurrency(inst.principal)}</td>
                    <td class="py-2 px-3 text-[#496B50] text-right">${this.formatCurrency(inst.interest)}</td>
                    <td class="py-2 px-3 text-[11px] text-[#496B50]">
                      <div class="text-[#202C24] font-medium">${inst.mode || 'Cash'}</div>
                      <div class="text-[10px] text-[#496B50]">${inst.paidDate ? this.formatDate(inst.paidDate) : 'Paid on time'}</div>
                    </td>
                    <td class="py-2 px-3">
                      <span class="px-2 py-0.5 bg-[#E8EFE5] text-[#496B50] border border-[#B6C9B2] text-[10px] font-semibold rounded">
                        ✓ ${I18n.t('client.statusPaid')}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="bg-[#E8EFE5]/60 px-6 py-4 border-t border-[#B6C9B2] flex flex-wrap justify-end gap-3">
            <button type="button" onclick="ClientPortal.downloadClosedLoanLedger('${loan.id}')" class="px-4 py-2 bg-[#E8EFE5] hover:bg-[#B6C9B2]/60 text-[#202C24] border border-[#B6C9B2] rounded-md text-xs font-semibold transition-colors">
              Download Ledger
            </button>
            <button type="button" onclick="ReceiptComponent.renderClosureModalForLoan('${loan.id}')" class="px-4 py-2 bg-[#202C24] hover:bg-[#496B50] text-white rounded-md text-xs font-semibold transition-colors">
              ${I18n.t('client.viewNoc')}
            </button>
            <button type="button" onclick="document.getElementById('closedLedgerModalBackdrop').remove()" class="px-4 py-2 border border-[#B6C9B2] bg-white rounded-md text-[#202C24] hover:bg-[#E8EFE5] text-xs font-semibold transition-colors">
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
    const modalEl = div.firstElementChild;
    document.body.appendChild(modalEl);
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        modalEl.remove();
        document.removeEventListener('keydown', onEsc);
      }
    };
    document.addEventListener('keydown', onEsc);
  },

  downloadClosedLoanLedger(loanId) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return;
    const rows = [
      ['Instalment', 'Due Date', 'Weekly EMI', 'Principal', 'Interest', 'Mode', 'Paid Date', 'Status'],
      ...loan.schedule.map(inst => [
        `W${inst.week}`,
        this.formatDate(inst.dueDate),
        inst.emi,
        inst.principal,
        inst.interest,
        inst.mode || 'Cash',
        inst.paidDate ? this.formatDate(inst.paidDate) : 'Paid on time',
        inst.status || 'Paid'
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${loan.id}_repayment_ledger.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
