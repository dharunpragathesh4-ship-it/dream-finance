// Dream Finance System - Central Reactive State Store & Business Logic
import { INITIAL_DATA } from '../data/excelData.js';
import { apiFetchState, apiRequest, getAuthToken } from '../services/api.js';

export class StateManager {
  constructor() {
    this.STORAGE_KEY = 'DREAM_FINANCE_STATE_V12';
    this.state = this.loadState();
    this.subscribers = [];
    this.onSyncError = null;
    this.initSchedulesIfNeeded();
  }

  setSyncErrorHandler(handler) {
    this.onSyncError = typeof handler === 'function' ? handler : null;
  }

  loadState() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed.followUpLogs)) parsed.followUpLogs = JSON.parse(JSON.stringify(INITIAL_DATA.followUpLogs || []));
        if (!Array.isArray(parsed.reassignmentHistory)) parsed.reassignmentHistory = JSON.parse(JSON.stringify(INITIAL_DATA.reassignmentHistory || []));
        if (!Array.isArray(parsed.agentQueryLog)) parsed.agentQueryLog = JSON.parse(JSON.stringify(INITIAL_DATA.agentQueryLog || []));
        if (!Array.isArray(parsed.expenditures)) parsed.expenditures = [];
        if (!Array.isArray(parsed.capitalRecords)) parsed.capitalRecords = [];
        if (!Array.isArray(parsed.badDebtRecords)) parsed.badDebtRecords = [];
        if (!Array.isArray(parsed.financialReports)) parsed.financialReports = [];
        if (Array.isArray(parsed.clients)) {
          parsed.clients.forEach(c => {
            if (!c.referredByAgentId) {
              const initClient = (INITIAL_DATA.clients || []).find(ic => ic.id === c.id);
              const loan = (parsed.loans || []).find(l => l.clientId === c.id);
              c.referredByAgentId = initClient?.referredByAgentId || loan?.agentId || 'AGT-01';
            }
          });
        }
        return parsed;
      }
    } catch (e) {
      console.warn("Could not read localStorage, loading default data.", e);
    }
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  saveState() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error("Failed to save state to localStorage", e);
    }
    this.notify();
  }

  resetState() {
    this.state = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.initSchedulesIfNeeded();
    this.saveState();
  }

  async syncFromServer() {
    if (!getAuthToken()) return false;
    try {
      const serverState = await apiFetchState();
      if (serverState && Array.isArray(serverState.loans)) {
        this.state = {
          ...JSON.parse(JSON.stringify(INITIAL_DATA)),
          ...serverState,
          expenditures: Array.isArray(serverState.expenditures) ? serverState.expenditures : [],
          capitalRecords: Array.isArray(serverState.capitalRecords) ? serverState.capitalRecords : [],
          badDebtRecords: Array.isArray(serverState.badDebtRecords) ? serverState.badDebtRecords : [],
          financialReports: Array.isArray(serverState.financialReports) ? serverState.financialReports : [],
        };
        this.initSchedulesIfNeeded();
        this.saveState();
        return true;
      }
    } catch (err) {
      console.warn('[API] Could not sync from server, using local state:', err.message);
    }
    return false;
  }

  syncMutation(method, path, body) {
    if (!getAuthToken()) return Promise.resolve(null);
    return apiRequest(method, path, body).catch(err => {
      console.warn(`[API] Background sync failed (${method} ${path}):`, err.message);
      if (this.onSyncError) {
        try {
          this.onSyncError(err, { method, path });
        } catch (cbErr) {
          console.error('Sync error handler failed:', cbErr);
        }
      }
      this.syncFromServer();
      return null;
    });
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notify() {
    this.subscribers.forEach(cb => {
      try { cb(this.state); } catch (e) { console.error("Subscriber error:", e); }
    });
  }

  initSchedulesIfNeeded() {
    let modified = false;
    const todayStr = new Date().toISOString().slice(0, 10);
    this.state.loans.forEach(loan => {
      if (!loan.schedule || loan.schedule.length === 0) {
        loan.schedule = this.generateScheduleForLoan(loan);
        modified = true;
      } else {
        loan.schedule.forEach(inst => {
          if (inst.status !== 'Paid' && inst.status !== 'Missed' && inst.status !== 'Partial' && inst.dueDate && inst.dueDate < todayStr) {
            inst.status = 'Missed';
            if (!inst.missedReason) inst.missedReason = 'Overdue payment';
            modified = true;
          }
        });
      }
      this.recalculateLoan(loan);
    });
    if (modified) {
      this.saveState();
    }
  }

  generateScheduleForLoan(loan) {
    const schedule = [];
    const weeks = loan.tenureWeeks;
    const baseDate = new Date(loan.disbursedDate || "2026-08-01");

    for (let w = 1; w <= weeks; w++) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + (w * 7));
      const dateStr = d.toISOString().split('T')[0];

      let status = "Upcoming";
      let paidDate = null;
      let receiptNo = null;
      let mode = null;
      let refId = null;

      if (w <= loan.totalPaidWeeks) {
        status = "Paid";
        paidDate = dateStr;
        receiptNo = `DFC-REC-2026-${String(100 + (w * 13)).padStart(4, '0')}`;
        mode = (w % 4 === 0) ? "UPI" : "Cash";
        refId = mode === "UPI" ? `UPI/26/${89000 + w}` : `CASH-${loan.id}-W${w}`;
      } else if (w === loan.totalPaidWeeks + 1) {
        status = "Due Today";
      }

      schedule.push({
        week: w,
        dueDate: dateStr,
        emi: loan.weeklyEmi,
        principal: loan.principalPerWeek,
        interest: loan.interestPerWeek,
        status,
        paidDate,
        receiptNo,
        mode,
        refId
      });
    }
    return schedule;
  }

  recalculateLoan(loan) {
    if (!loan.schedule || loan.schedule.length === 0) return;

    let paidPrincipal = 0;
    let paidInterest = 0;
    let totalPaidWeeks = 0;

    loan.schedule.forEach(inst => {
      const emiTotal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
      const instP = Number(inst.principal ?? loan.principalPerWeek ?? 0);
      const instI = Number(inst.interest ?? loan.interestPerWeek ?? Math.max(0, emiTotal - instP));

      if (inst.status === 'Paid') {
        paidPrincipal += instP;
        paidInterest += instI;
        totalPaidWeeks++;
      } else if (Number(inst.paidAmount || 0) > 0 && emiTotal > 0) {
        const partialAmt = Math.min(emiTotal, Number(inst.paidAmount));
        const pPart = Math.round((partialAmt * instP) / emiTotal);
        const iPart = Math.max(0, partialAmt - pPart);
        paidPrincipal += pPart;
        paidInterest += iPart;
      }
    });

    loan.totalPaidWeeks = totalPaidWeeks;
    loan.paidPrincipal = paidPrincipal;
    loan.paidInterest = paidInterest;
    loan.totalPaidAmount = paidPrincipal + paidInterest;
    loan.outstandingPrincipal = Math.max(0, loan.principal - paidPrincipal);
    loan.outstandingInterest = Math.max(0, loan.interest - paidInterest);
    loan.totalOutstanding = loan.outstandingPrincipal + loan.outstandingInterest;

    if (loan.totalPaidWeeks >= loan.tenureWeeks && loan.totalOutstanding === 0) {
      loan.status = 'Closed';
      if (!loan.closureCertificateNo) {
        const year = new Date().getFullYear();
        const existing = new Set(
          (this.state.loans || []).map(l => l.closureCertificateNo).filter(Boolean)
        );
        let seq = existing.size + 1;
        let candidate = `DFC-CLS-${year}-${String(seq).padStart(4, '0')}`;
        while (existing.has(candidate)) {
          seq += 1;
          candidate = `DFC-CLS-${year}-${String(seq).padStart(4, '0')}`;
        }
        loan.closureCertificateNo = candidate;
      }
    }
  }

  recordCollection({ loanId, weekNumber, mode, denominations, referenceId, agentId, amount }) {
    const loan = this.state.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Loan not found");

    const inst = loan.schedule.find(s => s.week === Number(weekNumber));
    if (!inst) throw new Error("Installment not found");

    if (inst.status === 'Paid') {
      throw new Error("This EMI installment has already been paid and acknowledged.");
    }

    const emiTotal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
    const alreadyPaid = Number(inst.paidAmount || 0);
    const remainingDue = Math.max(0, emiTotal - alreadyPaid);
    if (remainingDue <= 0) {
      throw new Error("No remaining balance on this installment.");
    }

    const collectAmt = amount != null ? Number(amount) : remainingDue;
    if (!Number.isFinite(collectAmt) || collectAmt <= 0 || collectAmt > remainingDue) {
      throw new Error(`Collection amount must be between ₹1 and ₹${remainingDue}.`);
    }

    const client = this.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: "9876543210" };
    const agent = this.state.agents.find(a => a.id === agentId) || { name: "Collection Agent", id: agentId };
    const sector = this.state.sectors.find(s => s.id === loan.sectorId) || { name: "Rameswaram Centre" };

    const receiptSeq = (this.state.receipts.length + 1045);
    const receiptNumber = `DFC-REC-2026-${String(receiptSeq).padStart(4, '0')}`;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const instPrincipal = Number(inst.principal ?? loan.principalPerWeek ?? 0);
    const remainingPrincipal = Math.max(0, Number(loan.principal || 0) - Number(loan.paidPrincipal || 0));
    const totalRepayable = Number(loan.totalRepayable || (Number(loan.principal || 0) + Number(loan.interest || 0)));
    const isFinalSettlement = Number(loan.totalPaidAmount || 0) + collectAmt >= totalRepayable;
    const rawPrincipal = emiTotal > 0 ? Math.round((collectAmt * instPrincipal) / emiTotal) : 0;
    const principalPart = isFinalSettlement
      ? remainingPrincipal
      : Math.min(remainingPrincipal, rawPrincipal);
    const interestPart = Math.max(0, collectAmt - principalPart);

    const newPaidAmount = alreadyPaid + collectAmt;
    inst.paidAmount = newPaidAmount;
    inst.status = newPaidAmount >= emiTotal ? 'Paid' : 'Partial';
    inst.paidDate = nowStr.substring(0, 10);
    inst.receiptNo = receiptNumber;
    inst.mode = mode;
    inst.refId = referenceId || (mode === 'Cash' ? `CASH-${receiptSeq}` : `TXN-${receiptSeq}`);
    inst.denominations = mode === 'Cash' ? denominations : null;

    this.recalculateLoan(loan);

    const receipt = {
      receiptNumber,
      loanId: loan.id,
      clientId: client.id,
      clientName: client.name,
      clientMobile: client.mobile,
      sectorName: sector.name,
      weekNumber: inst.week,
      amount: collectAmt,
      principalPart,
      interestPart,
      paymentDate: nowStr,
      mode,
      denominations: mode === 'Cash' ? denominations : null,
      referenceId: inst.refId,
      agentId: agent.id,
      agentName: agent.name,
      agentAcknowledged: true,
      whatsappStatus: `Delivered to +91 ${client.mobile}`
    };
    this.state.receipts.unshift(receipt);

    agent.totalCollections = (agent.totalCollections || 0) + inst.emi;
    agent.collectionsToday = (agent.collectionsToday || 0) + inst.emi;

    this.logAudit({
      user: `${agent.name} (${agent.id})`,
      role: "Collection Agent",
      action: "COLLECTION_RECORDED",
      entity: `Loan ${loan.id} / Week ${inst.week}`,
      details: `Collected ₹${inst.emi} via ${mode}. Ref: ${inst.refId}. Receipt #${receiptNumber} generated.`
    });

    this.saveState();
    this.syncMutation('POST', '/api/loans/collect', {
      loanId,
      weekNumber: Number(weekNumber),
      mode,
      amount: collectAmt,
      denominations: denominations || {},
      referenceId: inst.refId,
      idempotencyKey: `col-${loanId}-w${weekNumber}-${Date.now()}`,
    });
    return receipt;
  }

  forecloseLoan({ loanId, mode = 'Cash', referenceId = '', remarks = 'Force closed - all remaining EMIs paid in full', agentId }) {
    const loan = this.state.loans.find(l => l.id === loanId);
    if (!loan) throw new Error('Loan not found');
    if (loan.status === 'Closed') throw new Error('Loan is already closed');

    const unpaidSlots = (loan.schedule || []).filter(s => s.status !== 'Paid');
    const totalSettlementAmount = unpaidSlots.reduce((sum, s) => {
      const emiAmt = Number(s.emi ?? s.amount ?? loan.weeklyEmi ?? 0);
      const paidAmt = Number(s.paidAmount || 0);
      return sum + Math.max(0, emiAmt - paidAmt);
    }, 0);

    if (totalSettlementAmount <= 0) {
      throw new Error('No remaining EMI balance to settle on this loan');
    }

    const client = this.state.clients.find(c => c.id === loan.clientId) || { id: loan.clientId, name: loan.clientName, mobile: '9842000000' };
    const actorAgent = agentId
      ? (this.state.agents.find(a => a.id === agentId) || { id: agentId, name: loan.agentName || 'Collection Agent' })
      : { id: loan.agentId || 'ADMIN', name: 'Administrator' };
    const sector = this.state.sectors.find(s => s.id === loan.sectorId) || { name: 'Rameswaram Centre' };

    const nowStr = new Date().toISOString().substring(0, 10);
    const receiptNumber = `DFC-FC-2026-${String((this.state.receipts || []).length + 1).padStart(4, '0')}`;
    const closureCertificateNo = loan.closureCertificateNo || `DFC-CLS-${nowStr.slice(0, 4)}-${Date.now().toString().slice(-4)}`;
    const idempotencyKey = `fc-${loan.id}-${Date.now()}`;

    const principalSettled = Math.max(0, Number(loan.principal || 0) - Number(loan.paidPrincipal || 0));
    const interestSettled = Math.max(0, totalSettlementAmount - principalSettled);

    unpaidSlots.forEach(slot => {
      const emiAmt = Number(slot.emi ?? slot.amount ?? loan.weeklyEmi ?? 0);
      slot.paidAmount = emiAmt;
      slot.status = 'Paid';
      slot.paidDate = nowStr;
      slot.receiptNo = receiptNumber;
      slot.mode = mode;
      slot.refId = referenceId || `FC-${loan.id}`;
    });

    loan.status = 'Closed';
    loan.closureDate = nowStr;
    loan.closedDate = nowStr;
    loan.closureCertificateNo = closureCertificateNo;
    loan.settlementRemarks = remarks || 'Force closed - all remaining EMIs paid in full';
    loan.paidPrincipal = Number(loan.principal || 0);
    loan.paidInterest = Number(loan.interest || 0);
    loan.totalPaidAmount = Number(loan.paidPrincipal) + Number(loan.paidInterest);
    loan.outstandingPrincipal = 0;
    loan.outstandingInterest = 0;
    loan.totalOutstanding = 0;
    loan.totalPaidWeeks = loan.tenureWeeks;

    if (client && client.activeLoanId === loan.id) {
      client.activeLoanId = null;
      client.completedLoanId = loan.id;
    }

    const receipt = {
      receiptNumber,
      loanId: loan.id,
      clientId: client.id,
      clientName: client.name,
      clientMobile: client.mobile,
      sectorName: sector.name,
      weekNumber: loan.tenureWeeks,
      amount: totalSettlementAmount,
      principalPart: principalSettled,
      interestPart: interestSettled,
      paymentDate: nowStr,
      mode,
      denominations: null,
      referenceId: referenceId || `FC-${loan.id}`,
      agentId: actorAgent.id,
      agentName: actorAgent.name,
      agentAcknowledged: true,
      whatsappStatus: `Delivered to +91 ${client.mobile}`,
    };
    if (!Array.isArray(this.state.receipts)) this.state.receipts = [];
    this.state.receipts.unshift(receipt);

    if (!Array.isArray(this.state.foreclosureRecords)) this.state.foreclosureRecords = [];
    this.state.foreclosureRecords.unshift({
      foreclosureId: `FC-${Date.now().toString().slice(-6)}`,
      loanId: loan.id,
      clientId: client.id,
      agentId: actorAgent.id,
      foreclosedDate: nowStr,
      remainingWeeksSettled: unpaidSlots.length,
      principalSettled,
      interestSettled,
      totalSettlementAmount,
      mode,
      referenceId: referenceId || '',
      receiptNo: receiptNumber,
      closureCertificateNo,
      remarks: loan.settlementRemarks,
      processedBy: actorAgent.name,
    });

    const assignedAgent = this.state.agents.find(a => a.id === actorAgent.id);
    if (assignedAgent) {
      assignedAgent.totalCollections = (assignedAgent.totalCollections || 0) + totalSettlementAmount;
      assignedAgent.collectionsToday = (assignedAgent.collectionsToday || 0) + totalSettlementAmount;
    }

    this.logAudit({
      user: actorAgent.name,
      role: agentId ? 'Collection Agent' : 'Administrator',
      action: 'LOAN_FORCE_CLOSED',
      entity: loan.id,
      details: `Force closed ${unpaidSlots.length} remaining week(s) for ₹${totalSettlementAmount.toLocaleString('en-IN')} via ${mode}. Receipt #${receiptNumber}.`,
    });

    this.saveState();
    this.syncMutation('POST', '/api/loans/foreclose', {
      loanId: loan.id,
      mode,
      referenceId: referenceId || '',
      remarks: loan.settlementRemarks,
      idempotencyKey,
    });

    return { loan, receipt, totalSettlementAmount, closureCertificateNo };
  }

  recordNonPayment({ loanId, weekNumber, reason, followUpDate, remarks, agentId }) {
    const loan = this.state.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Loan not found");

    const inst = loan.schedule.find(s => s.week === Number(weekNumber));
    if (!inst) throw new Error("Installment not found");

    const client = this.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName };
    const agent = this.state.agents.find(a => a.id === agentId) || { name: "Collection Agent", id: agentId };
    const sector = this.state.sectors.find(s => s.id === loan.sectorId) || { name: "Rameswaram Centre" };

    inst.status = 'Missed';
    inst.missedReason = reason;
    inst.followUpDate = followUpDate;

    const npRecord = {
      id: `NP-2026-${String(this.state.nonPayments.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().substring(0, 10),
      loanId: loan.id,
      clientId: client.id,
      clientName: client.name,
      agentId: agent.id,
      agentName: agent.name,
      sectorName: sector.name,
      expectedAmount: inst.emi,
      reason,
      followUpDate,
      remarks: remarks || "Client requested follow-up collection.",
      acknowledgedByAgent: true
    };
    this.state.nonPayments.unshift(npRecord);

    this.logAudit({
      user: `${agent.name} (${agent.id})`,
      role: "Collection Agent",
      action: "NON_PAYMENT_ACKNOWLEDGED",
      entity: `Loan ${loan.id} / Week ${inst.week}`,
      details: `Recorded missed payment for ${client.name}. Reason: ${reason}. Follow-up: ${followUpDate}`
    });

    this.saveState();
    this.syncMutation('POST', '/api/loans/non-payment', {
      loanId,
      weekNumber: Number(weekNumber),
      reason,
      followUpDate,
      remarks: remarks || '',
    });
    return npRecord;
  }

  submitLoanRequest({ clientData, checklist, kyc, visit, agentId }) {
    const agent = this.state.agents.find(a => a.id === agentId) || { name: "Collection Agent", id: agentId };
    const cycle = this.state.loanCycles.find(c => c.id === clientData.cycleId);
    const sector = this.state.sectors.find(s => s.id === clientData.sectorId);

    let client = this.state.clients.find(c => (clientData.aadhaarNo && c.aadhaarNo === clientData.aadhaarNo) || c.mobile === clientData.mobile);
    if (!client) {
      client = {
        id: `CLI-${this.state.clients.length + 105}`,
        name: clientData.name,
        mobile: clientData.mobile,
        aadhaarNo: clientData.aadhaarNo || '',
        address: clientData.address,
        sectorId: clientData.sectorId,
        referredByAgentId: agent.id,
        occupation: clientData.occupation,
        householdMonthlyIncome: Number(clientData.householdMonthlyIncome) || 18000,
        residenceYears: Number(clientData.residenceYears) || 5,
        activeLoanId: null,
        kycStatus: "Verified",
        consentWhatsApp: true,
        avatar: ""
      };
      this.state.clients.push(client);
    }

    const selectedPrincipal =
      cycle.id === 'CYCLE-A' && [10200, 12500].includes(Number(clientData.principal))
        ? Number(clientData.principal)
        : cycle.principal;

    const reqId = `REQ-2026-${String(this.state.pendingLoanRequests.length + 103).padStart(3, '0')}`;
    const newRequest = {
      id: reqId,
      clientId: client.id,
      clientName: client.name,
      mobile: client.mobile,
      sectorId: sector ? sector.id : "SEC-01",
      sectorName: sector ? sector.name : "Rameswaram",
      agentId: agent.id,
      agentName: agent.name,
      cycleId: cycle.id,
      cycleName: cycle.name,
      principal: selectedPrincipal,
      tenureWeeks: cycle.tenureWeeks,
      weeklyEmi: cycle.weeklyEmi,
      requestDate: new Date().toISOString().substring(0, 10),
      status: "Pending Approval",
      checklist,
      kycVerification: kyc,
      inPersonVisit: visit
    };

    this.state.pendingLoanRequests.unshift(newRequest);

    this.logAudit({
      user: `${agent.name} (${agent.id})`,
      role: "Collection Agent",
      action: "LOAN_REQUEST_SUBMITTED",
      entity: `Request ${reqId}`,
      details: `Submitted loan application for ${client.name} (${cycle.name}). Credit Score: ${checklist.creditScore}.`
    });

    this.saveState();
    this.syncMutation('POST', '/api/loans/requests', {
      sectorId: sector ? sector.id : 'SEC-01',
      cycleId: cycle.id,
      principal: selectedPrincipal,
      clientData: {
        name: client.name,
        mobile: client.mobile,
        address: clientData.address || '',
        occupation: clientData.occupation || '',
      },
      visit: { fieldNote: visit?.agentRecommendation || '' },
    });
    return newRequest;
  }

  acceptLoanRequest(requestId, disbursementMode = "Direct Bank Transfer (NEFT)") {
    const req = this.state.pendingLoanRequests.find(r => r.id === requestId);
    if (!req) throw new Error("Request not found");

    req.status = "Awaiting Agent Disbursement";
    req.disbursementMode = disbursementMode;
    req.acceptedDate = new Date().toISOString().substring(0, 10);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "LOAN_REQUEST_ACCEPTED",
      entity: `Request ${requestId}`,
      details: `Accepted loan request for ${req.clientName} (₹${req.principal}). Sent to ${req.agentName} for disbursement via ${disbursementMode}.`
    });

    this.saveState();
    this.syncMutation('POST', `/api/loans/requests/${requestId}/accept`, { disbursementMode });
    return req;
  }

  submitAgentDisbursement(requestId, disbursedDate, disbursementNote = "") {
    const req = this.state.pendingLoanRequests.find(r => r.id === requestId);
    if (!req) throw new Error("Request not found");

    const finalDate = disbursedDate || new Date().toISOString().substring(0, 10);
    req.status = "Pending Admin Verification";
    req.agentDisbursedDate = finalDate;
    req.disbursementNote = disbursementNote;
    req.disbursementVerificationMessage = `Disbursed ₹${Number(req.principal).toLocaleString('en-IN')} to ${req.clientName} on ${finalDate} via ${req.disbursementMode} by ${req.agentName}.${disbursementNote ? ` Note: ${disbursementNote}` : ''}`;

    this.logAudit({
      user: `${req.agentName} (${req.agentId})`,
      role: "Collection Agent",
      action: "AGENT_DISBURSEMENT_SUBMITTED",
      entity: `Request ${requestId}`,
      details: req.disbursementVerificationMessage
    });

    this.saveState();
    this.syncMutation('POST', `/api/loans/requests/${requestId}/agent-disburse`, {
      disbursedDate: finalDate,
      note: disbursementNote,
    });
    return req;
  }

  approveLoanRequest(requestId, disbursementMode = "Direct Bank Transfer (NEFT)", disbursementRef = "NEFT-RMS-8921") {
    const reqIndex = this.state.pendingLoanRequests.findIndex(r => r.id === requestId);
    if (reqIndex === -1) throw new Error("Request not found");
    const req = this.state.pendingLoanRequests[reqIndex];

    const cycle = this.state.loanCycles.find(c => c.id === req.cycleId);
    const newLoanId = `LN-2026-${String(this.state.loans.length + 5).padStart(3, '0')}`;
    const todayStr = req.agentDisbursedDate || new Date().toISOString().substring(0, 10);
    const finalMode = req.disbursementMode || disbursementMode;

    const principal = Number(req.principal || cycle.principal);
    const totalRepayable = Number(cycle.totalRepayable || (cycle.tenureWeeks * cycle.weeklyEmi));
    const interest = Math.max(0, totalRepayable - principal);
    const principalPerWeek = totalRepayable > 0
      ? Math.round((cycle.weeklyEmi * principal) / totalRepayable)
      : cycle.principalPerWeek;
    const interestPerWeek = Math.max(0, cycle.weeklyEmi - principalPerWeek);

    const newLoan = {
      id: newLoanId,
      clientId: req.clientId,
      clientName: req.clientName,
      cycleId: cycle.id,
      cycleName: cycle.name,
      principal,
      interest,
      totalRepayable,
      tenureWeeks: cycle.tenureWeeks,
      weeklyEmi: cycle.weeklyEmi,
      principalPerWeek,
      interestPerWeek,
      disbursedDate: todayStr,
      disbursementMode: finalMode,
      disbursementRef,
      sectorId: req.sectorId,
      agentId: req.agentId,
      agentName: req.agentName,
      status: "Active",
      totalPaidWeeks: 0,
      totalPaidAmount: 0,
      paidPrincipal: 0,
      paidInterest: 0,
      outstandingPrincipal: principal,
      outstandingInterest: interest,
      totalOutstanding: totalRepayable,
      nextCollectionDate: this.calculateNextWeeklyDate(todayStr, 7),
      currentWeekNumber: 1,
      schedule: []
    };

    newLoan.schedule = this.generateScheduleForLoan(newLoan);
    if (newLoan.schedule[0]) {
      newLoan.schedule[0].status = "Due Today";
    }

    this.state.loans.unshift(newLoan);

    const client = this.state.clients.find(c => c.id === req.clientId);
    if (client) {
      client.activeLoanId = newLoanId;
    }

    this.state.pendingLoanRequests.splice(reqIndex, 1);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "LOAN_APPROVED_AND_DISBURSED",
      entity: `Loan ${newLoanId} (Req: ${requestId})`,
      details: `Approved & disbursed ₹${cycle.principal} to ${req.clientName}. Mode: ${disbursementMode}, Ref: ${disbursementRef}. Schedule generated.`
    });

    this.saveState();
    this.syncMutation('POST', `/api/loans/requests/${requestId}/approve`, {
      disbursementMode: finalMode,
      disbursementRef,
    });
    return newLoan;
  }

  rejectLoanRequest(requestId, reason) {
    const req = this.state.pendingLoanRequests.find(r => r.id === requestId);
    if (!req) throw new Error("Request not found");

    req.status = "Rejected";
    req.rejectionReason = reason;
    req.rejectedDate = new Date().toISOString().substring(0, 10);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "LOAN_REQUEST_REJECTED",
      entity: `Request ${requestId}`,
      details: `Rejected loan request for ${req.clientName}. Reason: ${reason}`
    });

    this.saveState();
    this.syncMutation('POST', `/api/loans/requests/${requestId}/reject`, { reason });
    return req;
  }

  addAgent({ name, mobile, email, assignedSectors }) {
    const newAgent = {
      id: `AGT-${String(this.state.agents.length + 1).padStart(2, '0')}`,
      name,
      mobile,
      email: email || `${name.toLowerCase().replace(/\s+/g, '')}@dreamfinancerms.com`,
      assignedSectors: assignedSectors || [],
      status: "Active",
      joinedDate: new Date().toISOString().substring(0, 10),
      totalCollections: 0,
      collectionsToday: 0,
      avatar: ""
    };

    this.state.agents.push(newAgent);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "AGENT_ADDED",
      entity: `Agent ${newAgent.id}`,
      details: `Created login account for ${name} (${newAgent.id}), Mobile: ${mobile}.`
    });

    this.saveState();
    this.syncMutation('POST', '/api/admin/agents', {
      name,
      mobile,
      email: newAgent.email,
      assignedSectors: assignedSectors || [],
    });
    return newAgent;
  }

  toggleAgentStatus(agentId, reason) {
    const agent = this.state.agents.find(a => a.id === agentId);
    if (!agent) throw new Error("Agent not found");

    if (agent.status === "Active") {
      agent.status = "Inactive";
      agent.deactivatedReason = reason || "Account deactivated by administrator. Historical records retained.";
      agent.deactivatedDate = new Date().toISOString().substring(0, 10);
    } else {
      agent.status = "Active";
      agent.deactivatedReason = null;
      agent.deactivatedDate = null;
    }

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: agent.status === "Active" ? "AGENT_ACTIVATED" : "AGENT_DEACTIVATED",
      entity: `Agent ${agent.id}`,
      details: `${agent.name} status updated to ${agent.status}. History and audit trail preserved.`
    });

    this.saveState();
    this.syncMutation('PATCH', `/api/admin/agents/${agentId}/status`, { reason: reason || '' });
    return agent;
  }

  addSector({ name, locality, collectionDays, defaultAgentId }) {
    const newSector = {
      id: `SEC-${String(this.state.sectors.length + 1).padStart(2, '0')}`,
      name,
      locality: locality || name,
      collectionDays: collectionDays || ["Monday", "Thursday"],
      defaultAgentId: defaultAgentId || (this.state.agents[0] ? this.state.agents[0].id : null),
      activeClientsCount: 0
    };

    this.state.sectors.push(newSector);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "SECTOR_ADDED",
      entity: `Centre ${newSector.id}`,
      details: `Added new locality centre: "${name}" (${newSector.locality}).`
    });

    this.saveState();
    this.syncMutation('POST', '/api/admin/sectors', {
      name,
      locality: newSector.locality,
      collectionDays: newSector.collectionDays,
      defaultAgentId: newSector.defaultAgentId,
    });
    return newSector;
  }

  addLoanCycle({ name, principal, interest, tenureWeeks, weeklyEmi, description }) {
    const p = Number(principal);
    const i = Number(interest);
    const weeks = Number(tenureWeeks);
    const total = p + i;
    const emi = Number(weeklyEmi);
    if (!emi || emi <= 0) {
      throw new Error("Please enter a valid Weekly EMI amount.");
    }
    const principalPerWeek = Math.round(p / weeks);
    const interestPerWeek = Math.max(0, emi - principalPerWeek);

    const newCycle = {
      id: `CYCLE-${String.fromCharCode(65 + this.state.loanCycles.length)}`,
      name,
      principal: p,
      interest: i,
      totalRepayable: total,
      tenureWeeks: weeks,
      weeklyEmi: emi,
      principalPerWeek,
      interestPerWeek,
      activeLoans: 0,
      description: description || `Custom ${weeks}-week credit cycle.`
    };

    this.state.loanCycles.push(newCycle);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "LOAN_CYCLE_ADDED",
      entity: `Cycle ${newCycle.id}`,
      details: `Created ${name} for ₹${p} over ${weeks} weeks (Weekly EMI ₹${emi}).`
    });

    this.saveState();
    this.syncMutation('POST', '/api/admin/cycles', {
      name,
      principal: p,
      interest: i,
      tenureWeeks: weeks,
      weeklyEmi: emi,
      description: newCycle.description,
    });
    return newCycle;
  }

  getWeeklyFinancialReport() {
    const cyclesData = this.state.loanCycles.map(cycle => {
      let principalCollected = 0;
      let interestCollected = 0;
      let totalEmiCollected = 0;
      let activeCount = 0;
      let outstandingPrincipal = 0;
      let outstandingInterest = 0;

      this.state.loans.forEach(loan => {
        if (loan.cycleId === cycle.id) {
          if (loan.status === 'Active') activeCount++;
          outstandingPrincipal += loan.outstandingPrincipal || 0;
          outstandingInterest += loan.outstandingInterest || 0;

          if (loan.schedule) {
            loan.schedule.forEach(inst => {
              const emiVal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
              const collectedAmt = inst.status === 'Paid' ? emiVal : Number(inst.paidAmount || 0);
              if (collectedAmt > 0) {
                const instP = inst.principal != null
                  ? Number(inst.principal)
                  : loan.principalPerWeek != null
                    ? Number(loan.principalPerWeek)
                    : loan.totalRepayable > 0
                      ? Math.round((emiVal * loan.principal) / loan.totalRepayable)
                      : 0;
                const pVal = inst.status === 'Paid'
                  ? instP
                  : emiVal > 0
                    ? Math.round((collectedAmt * instP) / emiVal)
                    : 0;
                const iVal = Math.max(0, collectedAmt - pVal);
                principalCollected += Number.isFinite(pVal) ? pVal : 0;
                interestCollected += Number.isFinite(iVal) ? iVal : 0;
                totalEmiCollected += Number.isFinite(collectedAmt) ? collectedAmt : 0;
              }
            });
          }
        }
      });

      return {
        cycleId: cycle.id,
        cycleName: cycle.name,
        principalAmount: cycle.principal,
        activeClients: activeCount,
        principalCollected,
        interestCollected,
        totalEmiCollected,
        outstandingPrincipal,
        outstandingInterest,
        totalOutstanding: outstandingPrincipal + outstandingInterest,
        capacityForNewCycles: Math.floor(principalCollected / cycle.principal)
      };
    });

    const totalPrincipal = cyclesData.reduce((acc, c) => acc + c.principalCollected, 0);
    const totalInterest = cyclesData.reduce((acc, c) => acc + c.interestCollected, 0);
    const totalCollected = cyclesData.reduce((acc, c) => acc + c.totalEmiCollected, 0);
    const totalOutstandingPrincipal = cyclesData.reduce((acc, c) => acc + c.outstandingPrincipal, 0);
    const totalOutstandingInterest = cyclesData.reduce((acc, c) => acc + c.outstandingInterest, 0);

    return {
      cyclesData,
      summary: {
        totalPrincipal,
        totalInterest,
        totalCollected,
        totalOutstandingPrincipal,
        totalOutstandingInterest,
        grandTotalOutstanding: totalOutstandingPrincipal + totalOutstandingInterest,
        newCycleFundingPool: totalPrincipal
      }
    };
  }

  getMonthlyFinancialReport(selectedMonth = null) {
    return this.getCompanyFinancialReport(selectedMonth);
  }

  getCompanyFinancialReport(selectedMonth = null) {
    const getInstPaidBreakdown = (loan, inst) => {
      const emiVal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
      const instP = Number(inst.principal ?? loan.principalPerWeek ?? 0);
      const instI = Number(inst.interest ?? loan.interestPerWeek ?? Math.max(0, emiVal - instP));

      if (inst.status === 'Paid') {
        return { p: instP, i: instI, total: instP + instI, isPaidFull: true };
      }
      const partialAmt = Number(inst.paidAmount || 0);
      if (partialAmt > 0 && emiVal > 0) {
        const capped = Math.min(emiVal, partialAmt);
        const p = Math.round((capped * instP) / emiVal);
        const i = Math.max(0, capped - p);
        return { p, i, total: capped, isPaidFull: false };
      }
      return { p: 0, i: 0, total: 0, isPaidFull: false };
    };

    const getLoanPaidMetrics = (loan) => {
      if (loan.status === 'Closed') {
        const p = Number(loan.principal || 0);
        const i = Number(loan.interest || 0);
        return {
          principalCollected: p,
          interestCollected: i,
          totalCollected: p + i,
          paidWeeks: Number(loan.tenureWeeks || (loan.schedule || []).length || 0)
        };
      }
      if (loan.schedule && loan.schedule.length > 0) {
        let p = 0;
        let i = 0;
        let total = 0;
        let paidWeeks = 0;
        loan.schedule.forEach(inst => {
          const b = getInstPaidBreakdown(loan, inst);
          if (b.total > 0) {
            p += b.p;
            i += b.i;
            total += b.total;
            if (b.isPaidFull) paidWeeks++;
          }
        });
        return {
          principalCollected: p,
          interestCollected: i,
          totalCollected: total,
          paidWeeks
        };
      }
      const p = Number(loan.paidPrincipal || (loan.status === 'Closed' ? loan.principal : 0) || 0);
      const i = Number(loan.paidInterest || (loan.status === 'Closed' ? loan.interest : 0) || 0);
      return {
        principalCollected: p,
        interestCollected: i,
        totalCollected: Number(loan.totalPaidAmount || (p + i)),
        paidWeeks: Number(loan.totalPaidWeeks || (loan.status === 'Closed' ? loan.tenureWeeks : 0) || 0)
      };
    };

    const cyclesData = this.state.loanCycles.map(cycle => {
      let principalCollected = 0;
      let interestCollected = 0;
      let totalEmiCollected = 0;
      let activeCount = 0;
      let closedCount = 0;
      let totalDisbursed = 0;
      let outstandingPrincipal = 0;
      let outstandingInterest = 0;

      this.state.loans.forEach(loan => {
        if (loan.cycleId === cycle.id) {
          if (loan.status === 'Active') activeCount++;
          else if (loan.status === 'Closed') closedCount++;

          totalDisbursed += Number(loan.principal || 0);
          outstandingPrincipal += Number(loan.outstandingPrincipal || 0);
          outstandingInterest += Number(loan.outstandingInterest || 0);

          const paid = getLoanPaidMetrics(loan);
          principalCollected += paid.principalCollected;
          interestCollected += paid.interestCollected;
          totalEmiCollected += paid.totalCollected;
        }
      });

      return {
        cycleId: cycle.id,
        cycleName: cycle.name,
        principalAmount: cycle.principal,
        activeClients: activeCount,
        closedClients: closedCount,
        totalAccounts: activeCount + closedCount,
        totalDisbursed,
        principalCollected,
        interestCollected,
        totalEmiCollected,
        outstandingPrincipal,
        outstandingInterest,
        totalOutstanding: outstandingPrincipal + outstandingInterest
      };
    });

    const overall = {
      activeLoansCount: this.state.loans.filter(l => l.status === 'Active').length,
      closedLoansCount: this.state.loans.filter(l => l.status === 'Closed').length,
      totalLoansCount: this.state.loans.length,
      totalDisbursed: cyclesData.reduce((acc, c) => acc + c.totalDisbursed, 0),
      totalPrincipal: cyclesData.reduce((acc, c) => acc + c.principalCollected, 0),
      totalInterest: cyclesData.reduce((acc, c) => acc + c.interestCollected, 0),
      totalCollected: cyclesData.reduce((acc, c) => acc + c.totalEmiCollected, 0),
      totalOutstandingPrincipal: cyclesData.reduce((acc, c) => acc + c.outstandingPrincipal, 0),
      totalOutstandingInterest: cyclesData.reduce((acc, c) => acc + c.outstandingInterest, 0),
      grandTotalOutstanding: 0,
      totalExpenses: 0,
      netBalance: 0
    };
    overall.grandTotalOutstanding = overall.totalOutstandingPrincipal + overall.totalOutstandingInterest;

    const activeAccounts = this.state.loans
      .filter(l => l.status === 'Active')
      .map(loan => {
        const client = this.state.clients.find(c => c.id === loan.clientId);
        const sector = this.state.sectors.find(s => s.id === loan.sectorId);
        const paid = getLoanPaidMetrics(loan);
        return {
          loanId: loan.id,
          clientId: loan.clientId,
          clientName: loan.clientName,
          mobile: client ? client.mobile : '-',
          sectorName: sector ? sector.name : 'Unassigned',
          agentName: loan.agentName || '-',
          cycleName: loan.cycleName,
          principal: Number(loan.principal || 0),
          interest: Number(loan.interest || 0),
          totalRepayable: Number(loan.totalRepayable || (Number(loan.principal || 0) + Number(loan.interest || 0))),
          paidPrincipal: paid.principalCollected,
          paidInterest: paid.interestCollected,
          totalPaidAmount: paid.totalCollected,
          outstandingPrincipal: Number(loan.outstandingPrincipal || 0),
          outstandingInterest: Number(loan.outstandingInterest || 0),
          totalOutstanding: Number(loan.totalOutstanding || 0),
          paidWeeks: paid.paidWeeks,
          tenureWeeks: Number(loan.tenureWeeks || paid.paidWeeks || 0),
          weeklyEmi: Number(loan.weeklyEmi || 0),
          disbursedDate: loan.disbursedDate || '-',
          nextCollectionDate: loan.nextCollectionDate || '-'
        };
      });

    const closedAccounts = this.state.loans
      .filter(l => l.status === 'Closed')
      .map(loan => {
        const client = this.state.clients.find(c => c.id === loan.clientId);
        const sector = this.state.sectors.find(s => s.id === loan.sectorId);
        const paid = getLoanPaidMetrics(loan);
        return {
          loanId: loan.id,
          clientId: loan.clientId,
          clientName: loan.clientName,
          mobile: client ? client.mobile : '-',
          sectorName: sector ? sector.name : 'Unassigned',
          agentName: loan.agentName || '-',
          cycleName: loan.cycleName,
          principal: Number(loan.principal || 0),
          interest: Number(loan.interest || 0),
          paidPrincipal: paid.principalCollected,
          paidInterest: paid.interestCollected,
          totalPaidAmount: paid.totalCollected,
          paidWeeks: paid.paidWeeks,
          tenureWeeks: Number(loan.tenureWeeks || paid.paidWeeks || 0),
          disbursedDate: loan.disbursedDate || '-',
          closureDate: loan.closureDate || '-',
          closureCertificateNo: loan.closureCertificateNo || '-',
          settlementRemarks: loan.settlementRemarks || 'Loan settled in full.'
        };
      });

    const monthMap = {};
    const ensureMonth = (ym) => {
      if (!ym || ym.length < 7) return null;
      const key = ym.slice(0, 7);
      if (!monthMap[key]) {
        monthMap[key] = {
          month: key,
          activePrincipal: 0,
          activeInterest: 0,
          closedPrincipal: 0,
          closedInterest: 0,
          totalPrincipal: 0,
          totalInterest: 0,
          totalCollected: 0,
          installmentsCount: 0,
          disbursedCount: 0,
          disbursedAmount: 0,
          closedCount: 0,
          totalExpenses: 0,
          expenseCount: 0,
          netBalance: 0
        };
      }
      return monthMap[key];
    };

    this.state.loans.forEach(loan => {
      if (loan.disbursedDate) {
        const dm = ensureMonth(loan.disbursedDate);
        if (dm) {
          dm.disbursedCount++;
          dm.disbursedAmount += Number(loan.principal || 0);
        }
      }

      if (loan.schedule && loan.schedule.length > 0) {
        loan.schedule.forEach(inst => {
          if ((inst.status === 'Paid' || inst.status === 'Partial' || Number(inst.paidAmount || 0) > 0) && inst.paidDate) {
            const b = getInstPaidBreakdown(loan, inst);
            if (b.total <= 0) return;
            const m = ensureMonth(inst.paidDate);
            if (m) {
              if (loan.status === 'Closed') {
                m.closedPrincipal += b.p;
                m.closedInterest += b.i;
              } else {
                m.activePrincipal += b.p;
                m.activeInterest += b.i;
              }
              m.totalPrincipal += b.p;
              m.totalInterest += b.i;
              m.totalCollected += b.total;
              if (b.isPaidFull) m.installmentsCount++;
            }
          }
        });
      } else if (loan.status === 'Closed') {
        const cm = ensureMonth(loan.closureDate || loan.disbursedDate);
        if (cm) {
          const paid = getLoanPaidMetrics(loan);
          cm.closedPrincipal += paid.principalCollected;
          cm.closedInterest += paid.interestCollected;
          cm.totalPrincipal += paid.principalCollected;
          cm.totalInterest += paid.interestCollected;
          cm.totalCollected += paid.totalCollected;
          cm.installmentsCount += paid.paidWeeks;
        }
      }

      if (loan.status === 'Closed' && loan.closureDate) {
        const cm = ensureMonth(loan.closureDate);
        if (cm) cm.closedCount++;
      }
    });

    (this.state.expenditures || []).forEach(exp => {
      const m = ensureMonth(exp.date);
      const amt = Number(exp.amount || 0);
      if (m && Number.isFinite(amt)) {
        m.totalExpenses += amt;
        m.expenseCount++;
      }
      if (Number.isFinite(amt)) {
        overall.totalExpenses += amt;
      }
    });

    Object.values(monthMap).forEach(m => {
      m.netBalance = m.totalInterest - m.totalExpenses;
    });
    overall.netBalance = overall.totalInterest - overall.totalExpenses;

    const monthlyHistory = Object.values(monthMap).sort((a, b) => b.month.localeCompare(a.month));
    const availableMonths = monthlyHistory.map(m => m.month);
    const activeMonthKey = (selectedMonth && monthMap[selectedMonth]) ? selectedMonth : (availableMonths[0] || new Date().toISOString().slice(0, 7));
    const currentMonth = monthMap[activeMonthKey] || {
      month: activeMonthKey,
      activePrincipal: 0,
      activeInterest: 0,
      closedPrincipal: 0,
      closedInterest: 0,
      totalPrincipal: 0,
      totalInterest: 0,
      totalCollected: 0,
      installmentsCount: 0,
      disbursedCount: 0,
      disbursedAmount: 0,
      closedCount: 0,
      totalExpenses: 0,
      expenseCount: 0,
      netBalance: 0
    };

    const currentMonthCycles = this.state.loanCycles.map(cycle => {
      let activeBorrowers = 0;
      let closedAccountsCount = 0;
      let disbursedCount = 0;
      let disbursedAmount = 0;
      let principalCollected = 0;
      let interestCollected = 0;
      let installmentsCount = 0;

      this.state.loans.forEach(loan => {
        if (loan.cycleId !== cycle.id) return;

        let hadMonthActivity = false;
        if (loan.disbursedDate && loan.disbursedDate.slice(0, 7) === activeMonthKey) {
          disbursedCount++;
          disbursedAmount += Number(loan.principal || 0);
          hadMonthActivity = true;
        }

        if (loan.schedule && loan.schedule.length > 0) {
          loan.schedule.forEach(inst => {
            if ((inst.status === 'Paid' || inst.status === 'Partial' || Number(inst.paidAmount || 0) > 0) && inst.paidDate && inst.paidDate.slice(0, 7) === activeMonthKey) {
              const b = getInstPaidBreakdown(loan, inst);
              if (b.total > 0) {
                principalCollected += b.p;
                interestCollected += b.i;
                if (b.isPaidFull) installmentsCount++;
                hadMonthActivity = true;
              }
            }
          });
        } else if (loan.status === 'Closed') {
          const refDate = loan.closureDate || loan.disbursedDate;
          if (refDate && refDate.slice(0, 7) === activeMonthKey) {
            const paid = getLoanPaidMetrics(loan);
            principalCollected += paid.principalCollected;
            interestCollected += paid.interestCollected;
            installmentsCount += paid.paidWeeks;
            hadMonthActivity = true;
          }
        }

        if (loan.status === 'Closed' && loan.closureDate && loan.closureDate.slice(0, 7) === activeMonthKey) {
          closedAccountsCount++;
        } else if (loan.status === 'Active' && hadMonthActivity) {
          activeBorrowers++;
        }
      });

      return {
        cycleId: cycle.id,
        cycleName: cycle.name,
        activeBorrowers,
        closedAccounts: closedAccountsCount,
        disbursedCount,
        disbursedAmount,
        principalCollected,
        interestCollected,
        totalCollected: principalCollected + interestCollected,
        installmentsCount
      };
    });

    return {
      cyclesData,
      summary: overall,
      activeAccounts,
      closedAccounts,
      monthlyHistory,
      availableMonths,
      selectedMonth: activeMonthKey,
      currentMonth,
      currentMonthCycles
    };
  }

  getActiveClientsReport() {
    return this.state.clients.map(client => {
      const activeLoan = this.state.loans.find(l => l.id === client.activeLoanId && l.status === 'Active');
      const sector = this.state.sectors.find(s => s.id === client.sectorId) || { name: "Unassigned" };
      return {
        client,
        sectorName: sector.name,
        activeLoan: activeLoan || null
      };
    });
  }

  getDailyCashReconciliation(agentId) {
    const receiptsToday = this.state.receipts.filter(r => (!agentId || r.agentId === agentId) && r.mode === 'Cash');

    const denominationSummary = {
      500: 0,
      200: 0,
      100: 0,
      50: 0,
      20: 0,
      10: 0,
      coins: 0
    };

    let totalCashAmount = 0;

    receiptsToday.forEach(r => {
      totalCashAmount += Number(r.amount);
      if (r.denominations) {
        Object.keys(r.denominations).forEach(denom => {
          if (denominationSummary[denom] !== undefined) {
            denominationSummary[denom] += Number(r.denominations[denom] || 0);
          }
        });
      }
    });

    return {
      agentId,
      receiptCount: receiptsToday.length,
      totalCashAmount,
      denominationSummary,
      status: "Balanced & Reconciled with Field Receipts"
    };
  }

  logAudit({ user, role, action, entity, details }) {
    const entry = {
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: user || "System",
      role: role || "System",
      action: action || "UPDATE",
      entity: entity || "General",
      details: details || ""
    };
    this.state.auditLog.unshift(entry);
    if (this.state.auditLog.length > 150) {
      this.state.auditLog.pop();
    }
  }

  getAgentReferralReport(agentId) {
    const agent = this.state.agents.find(a => a.id === agentId);
    if (!agent) return null;

    const refDateStr = '2026-12-08';
    const refDate = new Date(refDateStr);
    const msPerDay = 86400000;

    const sectorMap = {};
    (this.state.sectors || []).forEach(s => { sectorMap[s.id] = s.name; });

    const assignedCentreNames = (agent.assignedSectors || []).map(id => sectorMap[id] || id);

    const referredClients = (this.state.clients || []).filter(c => {
      if (c.referredByAgentId) return c.referredByAgentId === agentId;
      const linkedLoan = (this.state.loans || []).find(l => l.clientId === c.id);
      return linkedLoan ? linkedLoan.agentId === agentId : false;
    });

    const followUps = this.state.followUpLogs || [];
    const borrowerRows = [];

    let totalDisbursed = 0;
    let activeLoansCount = 0;
    let totalEmisDueOrPaid = 0;
    let totalEmisOnTime = 0;
    let overdueBorrowersCount = 0;
    let totalOverdueAmount = 0;
    let defaultedCount = 0;
    let par30Amount = 0;
    let par60Amount = 0;
    let par90Amount = 0;

    const ageingBuckets = { '0-7': 0, '8-30': 0, '31-60': 0, '60+': 0 };
    const monthOnTimeMap = {};

    referredClients.forEach(client => {
      const clientLoans = (this.state.loans || []).filter(l => l.clientId === client.id);
      const primaryLoan = clientLoans.find(l => l.status === 'Active') || clientLoans[0] || null;
      const centreName = sectorMap[client.sectorId] || 'Unassigned';

      if (!primaryLoan) {
        borrowerRows.push({
          clientId: client.id,
          borrowerName: client.name,
          mobile: client.mobile,
          sectorId: client.sectorId,
          sectorName: centreName,
          loanId: client.pendingRequestId || 'Pending',
          disbursedDate: '-',
          weeklyEmi: 0,
          paidWeeks: 0,
          totalWeeks: 0,
          daysOverdue: 0,
          overdueAmount: 0,
          outstandingPrincipal: 0,
          status: 'On track',
          reasonCode: 'None',
          lastFollowUpDate: '-',
          lastFollowUpNote: 'Pending approval'
        });
        return;
      }

      totalDisbursed += Number(primaryLoan.principal || 0);
      if (primaryLoan.status === 'Active') activeLoansCount++;

      let paidWeeks = Number(primaryLoan.totalPaidWeeks || 0);
      const totalWeeks = Number(primaryLoan.tenureWeeks || paidWeeks || 0);
      let daysOverdue = 0;
      let overdueAmount = 0;

      if (primaryLoan.schedule && primaryLoan.schedule.length > 0) {
        paidWeeks = 0;
        primaryLoan.schedule.forEach(inst => {
          const due = new Date(inst.dueDate);
          const ym = inst.dueDate ? inst.dueDate.slice(0, 7) : null;

          if (inst.status === 'Paid') {
            paidWeeks++;
            totalEmisDueOrPaid++;
            const paidDt = inst.paidDate ? new Date(inst.paidDate) : due;
            const isOnTime = paidDt <= due;
            if (isOnTime) totalEmisOnTime++;
            if (ym) {
              if (!monthOnTimeMap[ym]) monthOnTimeMap[ym] = { month: ym, total: 0, onTime: 0 };
              monthOnTimeMap[ym].total++;
              if (isOnTime) monthOnTimeMap[ym].onTime++;
            }
          } else if (inst.dueDate && due < refDate) {
            const diffDays = Math.floor((refDate - due) / msPerDay);
            if (diffDays > daysOverdue) daysOverdue = diffDays;
            overdueAmount += Number(inst.emi || 0);
            totalEmisDueOrPaid++;
            if (ym) {
              if (!monthOnTimeMap[ym]) monthOnTimeMap[ym] = { month: ym, total: 0, onTime: 0 };
              monthOnTimeMap[ym].total++;
            }
          }
        });
      } else if (primaryLoan.status === 'Closed') {
        totalEmisDueOrPaid += paidWeeks;
        totalEmisOnTime += paidWeeks;
        const cm = (primaryLoan.closureDate || primaryLoan.disbursedDate || '').slice(0, 7);
        if (cm) {
          if (!monthOnTimeMap[cm]) monthOnTimeMap[cm] = { month: cm, total: 0, onTime: 0 };
          monthOnTimeMap[cm].total += paidWeeks;
          monthOnTimeMap[cm].onTime += paidWeeks;
        }
      }

      let status = 'On track';
      if (primaryLoan.isDefaulted || daysOverdue > 90) {
        status = 'NPA / Default';
        defaultedCount++;
      } else if (daysOverdue > 30) {
        status = 'Serious';
      } else if (daysOverdue >= 8) {
        status = 'Overdue';
      } else if (daysOverdue >= 1) {
        status = 'Late';
      }

      if (daysOverdue > 0) {
        overdueBorrowersCount++;
        totalOverdueAmount += overdueAmount;
        if (daysOverdue <= 7) ageingBuckets['0-7'] += overdueAmount;
        else if (daysOverdue <= 30) ageingBuckets['8-30'] += overdueAmount;
        else if (daysOverdue <= 60) ageingBuckets['31-60'] += overdueAmount;
        else ageingBuckets['60+'] += overdueAmount;

        const outP = Number(primaryLoan.outstandingPrincipal || 0);
        if (daysOverdue >= 30) par30Amount += outP;
        if (daysOverdue >= 60) par60Amount += outP;
        if (daysOverdue >= 90) par90Amount += outP;
      }

      const clientFollowUps = followUps
        .filter(f => f.clientId === client.id || f.loanId === primaryLoan.id)
        .sort((a, b) => b.date.localeCompare(a.date));
      const latestFu = clientFollowUps[0];

      borrowerRows.push({
        clientId: client.id,
        borrowerName: client.name,
        mobile: client.mobile,
        sectorId: client.sectorId,
        sectorName: centreName,
        loanId: primaryLoan.id,
        loanStatus: primaryLoan.status,
        disbursedDate: primaryLoan.disbursedDate || '-',
        weeklyEmi: Number(primaryLoan.weeklyEmi || 0),
        paidWeeks,
        totalWeeks,
        daysOverdue,
        overdueAmount,
        outstandingPrincipal: Number(primaryLoan.outstandingPrincipal || 0),
        status,
        reasonCode: latestFu?.reasonCode || 'None',
        lastFollowUpDate: latestFu ? latestFu.date : '-',
        lastFollowUpNote: latestFu ? `${latestFu.type}: ${latestFu.outcome}` : '-'
      });
    });

    const onTimePct = totalEmisDueOrPaid > 0 ? Math.round((totalEmisOnTime / totalEmisDueOrPaid) * 100) : 100;
    const overduePct = referredClients.length > 0 ? (overdueBorrowersCount / referredClients.length) * 100 : 0;
    const totalActiveOutstandingPrincipal = borrowerRows.reduce((s, r) => s + r.outstandingPrincipal, 0);

    const par = {
      par30Pct: totalActiveOutstandingPrincipal > 0 ? Math.round((par30Amount / totalActiveOutstandingPrincipal) * 100) : 0,
      par60Pct: totalActiveOutstandingPrincipal > 0 ? Math.round((par60Amount / totalActiveOutstandingPrincipal) * 100) : 0,
      par90Pct: totalActiveOutstandingPrincipal > 0 ? Math.round((par90Amount / totalActiveOutstandingPrincipal) * 100) : 0,
      par30Amount,
      par60Amount,
      par90Amount
    };

    const hasSeriousOverdue = borrowerRows.some(r => r.daysOverdue > 30);
    const isAutoFlagged = overduePct > 15 || hasSeriousOverdue;
    const flagReasons = [];
    if (overduePct > 15) flagReasons.push(`Overdue borrowers (${overduePct.toFixed(0)}%) exceeds 15% threshold`);
    if (hasSeriousOverdue) flagReasons.push('At least one referred EMI is 30+ days overdue');

    const sameCentreClients = (this.state.clients || []).filter(c => (agent.assignedSectors || []).includes(c.sectorId));
    let centreTotalEmis = 0;
    let centreOnTimeEmis = 0;
    sameCentreClients.forEach(c => {
      const l = (this.state.loans || []).find(ln => ln.clientId === c.id);
      if (l && l.schedule && l.schedule.length > 0) {
        l.schedule.forEach(inst => {
          const due = new Date(inst.dueDate);
          if (inst.status === 'Paid') {
            centreTotalEmis++;
            if (!inst.paidDate || new Date(inst.paidDate) <= due) centreOnTimeEmis++;
          } else if (inst.dueDate && due < refDate) {
            centreTotalEmis++;
          }
        });
      }
    });
    const centreAvgOnTimePct = centreTotalEmis > 0 ? Math.round((centreOnTimeEmis / centreTotalEmis) * 100) : 100;

    const monthlyTrend = Object.values(monthOnTimeMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(m => ({
        month: m.month,
        onTimePct: m.total > 0 ? Math.round((m.onTime / m.total) * 100) : 100,
        totalEmis: m.total
      }));

    const queryLog = (this.state.agentQueryLog || []).filter(q => q.agentId === agentId);
    const reassignments = (this.state.reassignmentHistory || []).filter(r => r.fromAgentId === agentId || r.toAgentId === agentId);

    return {
      agent,
      assignedCentreNames,
      kpis: {
        borrowersReferred: referredClients.length,
        activeLoans: activeLoansCount,
        totalDisbursed,
        onTimePct,
        overdueBorrowersCount,
        totalOverdueAmount,
        defaultedCount,
        par
      },
      borrowerRows,
      ageingBuckets,
      monthlyTrend,
      isAutoFlagged,
      flagReasons,
      fairness: {
        sampleSize: referredClients.length,
        belowMinSample: referredClients.length < 10,
        centreAvgOnTimePct
      },
      queryLog,
      reassignments
    };
  }

  addFollowUpLog({ agentId, clientId, loanId, type, outcome, reasonCode }) {
    if (!Array.isArray(this.state.followUpLogs)) this.state.followUpLogs = [];
    const entry = {
      id: `FU-2026-${String(this.state.followUpLogs.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      clientId,
      loanId,
      agentId,
      type: type || 'Call',
      outcome: outcome || 'Followed up with borrower.',
      reasonCode: reasonCode || 'None'
    };
    this.state.followUpLogs.unshift(entry);
    this.saveState();
    this.syncMutation('POST', '/api/agent/followups', {
      clientId,
      loanId,
      type: entry.type,
      outcome: entry.outcome,
      reasonCode: entry.reasonCode,
    });
    return entry;
  }

  raiseAgentQuery({ agentId, clientId, loanId, borrowerName, issue, deadlineDays = 3 }) {
    if (!Array.isArray(this.state.agentQueryLog)) this.state.agentQueryLog = [];
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + Number(deadlineDays || 3));
    const entry = {
      id: `QRY-2026-${String(this.state.agentQueryLog.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      agentId,
      clientId,
      borrowerName,
      loanId,
      issue,
      agentResponse: '',
      actionPlan: '',
      adminRemark: '',
      status: 'Open',
      deadlineDate: deadline.toISOString().slice(0, 10)
    };
    this.state.agentQueryLog.unshift(entry);
    this.logAudit({
      user: 'Administrator',
      role: 'Administrator',
      action: 'AGENT_QUERY_RAISED',
      entity: `${agentId} / ${loanId}`,
      details: issue
    });
    this.saveState();
    this.syncMutation('POST', '/api/agent/queries', {
      agentId,
      clientId,
      loanId,
      borrowerName,
      issue,
      deadlineDays: Number(deadlineDays || 3),
    });
    return entry;
  }

  updateAgentQuery({ queryId, agentResponse, actionPlan, adminRemark, status }) {
    const q = (this.state.agentQueryLog || []).find(item => item.id === queryId);
    if (!q) throw new Error('Query record not found');
    if (agentResponse !== undefined) q.agentResponse = agentResponse;
    if (actionPlan !== undefined) q.actionPlan = actionPlan;
    if (adminRemark !== undefined) q.adminRemark = adminRemark;
    if (status) q.status = status;
    this.saveState();
    this.syncMutation('PATCH', `/api/agent/queries/${queryId}`, {
      agentResponse,
      actionPlan,
      adminRemark,
      status,
    });
    return q;
  }

  addExpenditure({ date, category, description, mode, amount, agentId, agentName }) {
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new Error('Expenditure amount must be greater than 0.');
    }
    if (!Array.isArray(this.state.expenditures)) {
      this.state.expenditures = [];
    }
    const submittedBy = agentName || 'Administrator';
    const exp = {
      id: `EXP-${Date.now().toString().slice(-6)}`,
      date: date || new Date().toISOString().slice(0, 10),
      category: category || 'Miscellaneous',
      description: (description || '').trim() || category || 'Company Expense',
      mode: mode || 'Cash',
      amount: numAmount,
      agentId: agentId || 'ADMIN',
      submittedBy,
    };
    this.state.expenditures.unshift(exp);
    this.logAudit({
      user: agentId ? `${submittedBy} (${agentId})` : 'Administrator',
      role: agentId ? 'Collection Agent' : 'Administrator',
      action: 'EXPENDITURE_RECORDED',
      entity: exp.id,
      details: `${exp.category}: ₹${numAmount.toLocaleString('en-IN')} (${exp.description})`,
    });
    this.saveState();
    this.syncMutation('POST', '/api/agent/expenses', {
      date: exp.date,
      category: exp.category,
      description: exp.description,
      mode: exp.mode,
      amount: exp.amount,
    });
    return exp;
  }

  deleteExpenditure(id) {
    if (!Array.isArray(this.state.expenditures)) return;
    this.state.expenditures = this.state.expenditures.filter(e => e.id !== id);
    this.saveState();
    this.syncMutation('DELETE', `/api/agent/expenses/${id}`);
  }

  getFinancialYearFromDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string' || dateStr.length < 7) return '';
    const year = Number(dateStr.slice(0, 4));
    const month = Number(dateStr.slice(5, 7));
    if (!Number.isFinite(year) || !Number.isFinite(month)) return '';
    const startYear = month >= 4 ? year : year - 1;
    return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
  }

  getFinancialYearBounds(fy) {
    const match = /^(\d{4})-(\d{2})$/.exec(String(fy || ''));
    if (!match) return null;
    const startYear = Number(match[1]);
    return {
      startDate: `${startYear}-04-01`,
      endDate: `${startYear + 1}-03-31`,
    };
  }

  extractInterestEvents() {
    const receipts = this.state.receipts || [];
    const loans = this.state.loans || [];
    const events = [];
    const seenReceiptNos = new Set();

    receipts.forEach(r => {
      const receiptNo = r.receiptNumber || r.receiptNo;
      if (receiptNo) seenReceiptNos.add(receiptNo);
      const date = r.collectedDate || r.date;
      const interest = Number(r.interestPart ?? r.interestComponent ?? r.interestPaid ?? 0);
      if (date && Number.isFinite(interest) && interest > 0) {
        events.push({ date: String(date).slice(0, 10), interest });
      }
    });

    loans.forEach(loan => {
      const totalRepay = Number(loan.totalRepayable || loan.totalPayable || 0);
      const interestRatio = totalRepay > 0 ? Number(loan.interest || 0) / totalRepay : 0;

      if (Array.isArray(loan.schedule) && loan.schedule.length > 0) {
        loan.schedule.forEach(inst => {
          if ((inst.status === 'Paid' || inst.status === 'Partial' || Number(inst.paidAmount || 0) > 0) && inst.paidDate) {
            if (inst.receiptNumber && seenReceiptNos.has(inst.receiptNumber)) return;
            if (inst.receiptNo && seenReceiptNos.has(inst.receiptNo)) return;
            const emiVal = Number(inst.emi ?? inst.amount ?? loan.weeklyEmi ?? 0);
            const instP = Number(inst.principal ?? loan.principalPerWeek ?? 0);
            const instI = Number(inst.interest ?? loan.interestPerWeek ?? Math.max(0, emiVal - instP));
            let interest = 0;
            if (inst.status === 'Paid') {
              interest = instI;
            } else if (Number(inst.paidAmount || 0) > 0 && emiVal > 0) {
              const capped = Math.min(emiVal, Number(inst.paidAmount));
              const p = Math.round((capped * instP) / emiVal);
              interest = Math.max(0, capped - p);
            }
            if (interest > 0) {
              events.push({ date: String(inst.paidDate).slice(0, 10), interest });
            }
          }
        });
      } else if (loan.status === 'Closed') {
        const hasLoanReceipts = receipts.some(r => r.loanId === (loan.id || loan.loanId));
        if (!hasLoanReceipts) {
          const refDate = loan.closureDate || loan.disbursedDate;
          const interest = Number(loan.paidInterest ?? loan.interest ?? 0);
          if (refDate && interest > 0) {
            events.push({ date: String(refDate).slice(0, 10), interest });
          }
        }
      }
    });

    return events;
  }

  getAnnualCapitalProfitability({ financialYear, startDate, endDate } = {}) {
    const capitalRecords = (this.state.capitalRecords || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const loans = this.state.loans || [];
    const interestEvents = this.extractInterestEvents();
    const history = (this.state.financialReports || [])
      .filter(r => r.reportType === 'ANNUAL_CAPITAL')
      .slice()
      .sort((a, b) => String(b.periodKey).localeCompare(String(a.periodKey)));

    const fySet = new Set();
    capitalRecords.forEach(c => {
      const fy = c.financialYear || this.getFinancialYearFromDate(c.date);
      if (fy) fySet.add(fy);
    });
    loans.forEach(l => {
      const fy = this.getFinancialYearFromDate(l.disbursedDate);
      if (fy) fySet.add(fy);
    });
    interestEvents.forEach(e => {
      const fy = this.getFinancialYearFromDate(e.date);
      if (fy) fySet.add(fy);
    });
    const currentFy = this.getFinancialYearFromDate(new Date().toISOString().slice(0, 10));
    if (currentFy) fySet.add(currentFy);

    const availableFinancialYears = Array.from(fySet).sort((a, b) => b.localeCompare(a));

    const computeForBounds = (b) => {
      const manualCapital = capitalRecords
        .filter(c => c.date <= b.endDate)
        .reduce((sum, c) => sum + (c.type === 'Withdrawal' ? -Number(c.amount || 0) : Number(c.amount || 0)), 0);

      const disbursedCapital = loans
        .filter(l => !l.disbursedDate || l.disbursedDate <= b.endDate)
        .reduce((sum, l) => sum + Number(l.principal || 0), 0);

      const totalCapital = Math.max(0, manualCapital > 0 ? manualCapital : disbursedCapital);
      const interestRecovered12M = interestEvents
        .filter(e => e.date >= b.startDate && e.date <= b.endDate)
        .reduce((sum, e) => sum + Number(e.interest || 0), 0);

      const annualInterestReturnPct = totalCapital > 0
        ? Number(((interestRecovered12M / totalCapital) * 100).toFixed(2))
        : 0;

      return { totalCapital, interestRecovered12M, annualInterestReturnPct };
    };

    const yearlyRows = availableFinancialYears.map(fy => {
      const b = this.getFinancialYearBounds(fy);
      return {
        financialYear: fy,
        startDate: b.startDate,
        endDate: b.endDate,
        ...computeForBounds(b),
      };
    });

    const activeFy = financialYear && availableFinancialYears.includes(financialYear)
      ? financialYear
      : (availableFinancialYears[0] || currentFy);

    const bounds = (startDate && endDate)
      ? { startDate, endDate }
      : (this.getFinancialYearBounds(activeFy) || {
          startDate: `${new Date().getFullYear()}-04-01`,
          endDate: `${new Date().getFullYear() + 1}-03-31`,
        });

    const activeMetrics = computeForBounds(bounds);

    return {
      selectedFinancialYear: activeFy,
      startDate: bounds.startDate,
      endDate: bounds.endDate,
      availableFinancialYears,
      totalCapital: activeMetrics.totalCapital,
      interestRecovered12M: activeMetrics.interestRecovered12M,
      annualInterestReturnPct: activeMetrics.annualInterestReturnPct,
      yearlyRows,
      capitalRecords,
      history,
    };
  }

  extractOverdueBadDebtLosses() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayMs = new Date(todayStr).getTime();
    const msPerDay = 86400000;
    const loans = this.state.loans || [];
    const badDebtRecords = this.state.badDebtRecords || [];
    const seenLoanIds = new Set();
    const overdueLosses = [];

    badDebtRecords.forEach(bd => {
      if (seenLoanIds.has(bd.loanId)) return;
      seenLoanIds.add(bd.loanId);
      overdueLosses.push({
        id: bd.id,
        loanId: bd.loanId,
        clientName: bd.clientName || bd.clientId,
        recognizedDate: bd.recognizedDate,
        financialYear: bd.financialYear || this.getFinancialYearFromDate(bd.recognizedDate),
        daysOverdue: 0,
        overdueInstallments: 0,
        amount: Number(bd.amount || 0),
        reason: bd.reason || 'Recognized Bad Debt',
      });
    });

    loans.forEach(loan => {
      const lid = loan.id || loan.loanId;
      if (seenLoanIds.has(lid) || loan.status === 'Closed') return;

      let overdueAmount = 0;
      let overdueInstallments = 0;
      let maxDaysOverdue = 0;
      let earliestOverdueDate = '';

      if (Array.isArray(loan.schedule) && loan.schedule.length > 0) {
        loan.schedule.forEach(inst => {
          if (inst.status === 'Paid') return;
          if (inst.dueDate && inst.dueDate < todayStr) {
            const dueAmt = Number(inst.emi ?? inst.amountDue ?? loan.weeklyEmi ?? 0);
            const paidAmt = Number(inst.paidAmount || 0);
            const unpaid = Math.max(0, dueAmt - paidAmt);
            if (unpaid > 0) {
              overdueAmount += unpaid;
              overdueInstallments += 1;
              const days = Math.floor((todayMs - new Date(inst.dueDate).getTime()) / msPerDay);
              if (days > maxDaysOverdue) maxDaysOverdue = days;
              if (!earliestOverdueDate || inst.dueDate < earliestOverdueDate) {
                earliestOverdueDate = inst.dueDate;
              }
            }
          }
        });
      }

      if (overdueAmount > 0) {
        seenLoanIds.add(lid);
        overdueLosses.push({
          id: `OD-${lid}`,
          loanId: lid,
          clientName: loan.clientName || loan.clientId,
          recognizedDate: earliestOverdueDate,
          financialYear: this.getFinancialYearFromDate(earliestOverdueDate),
          daysOverdue: maxDaysOverdue,
          overdueInstallments,
          amount: overdueAmount,
          reason: `${overdueInstallments} overdue EMI(s) · ${maxDaysOverdue}d overdue`,
        });
      }
    });

    return overdueLosses.sort((a, b) => String(b.recognizedDate).localeCompare(String(a.recognizedDate)));
  }

  getNetProfitReport({ periodType = 'Monthly', financialYear = 'ALL', startDate = '', endDate = '' } = {}) {
    const validPeriodType = ['Monthly', 'Quarterly', 'Yearly', 'FY'].includes(periodType) ? periodType : 'Monthly';
    const interestEvents = this.extractInterestEvents();
    const expenditures = this.state.expenditures || [];
    const badDebtRecords = this.extractOverdueBadDebtLosses();
    const history = (this.state.financialReports || [])
      .filter(r => r.reportType === 'NET_PROFIT')
      .slice()
      .sort((a, b) => String(b.periodKey).localeCompare(String(a.periodKey)));

    const fyBounds = financialYear && financialYear !== 'ALL' ? this.getFinancialYearBounds(financialYear) : null;
    const inRange = (d) => {
      if (!d) return false;
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      if (fyBounds && (d < fyBounds.startDate || d > fyBounds.endDate)) return false;
      return true;
    };

    const getPeriodKey = (d) => {
      if (!d || d.length < 7) return null;
      const y = d.slice(0, 4);
      const m = Number(d.slice(5, 7));
      if (validPeriodType === 'Monthly') return d.slice(0, 7);
      if (validPeriodType === 'Quarterly') return `${y}-Q${Math.ceil(m / 3)}`;
      if (validPeriodType === 'Yearly') return y;
      return this.getFinancialYearFromDate(d);
    };

    const fySet = new Set();
    interestEvents.forEach(e => { const fy = this.getFinancialYearFromDate(e.date); if (fy) fySet.add(fy); });
    expenditures.forEach(e => { const fy = this.getFinancialYearFromDate(e.date); if (fy) fySet.add(fy); });
    badDebtRecords.forEach(b => { const fy = this.getFinancialYearFromDate(b.recognizedDate); if (fy) fySet.add(fy); });
    const availableFinancialYears = Array.from(fySet).sort((a, b) => b.localeCompare(a));

    const bucketMap = new Map();
    const ensureBucket = (d) => {
      const key = getPeriodKey(d);
      if (!key) return null;
      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          periodKey: key,
          interestRecovered: 0,
          totalCompanyExpenses: 0,
          badDebtLosses: 0,
          netProfit: 0,
        });
      }
      return bucketMap.get(key);
    };

    interestEvents.forEach(ev => {
      if (!inRange(ev.date)) return;
      const b = ensureBucket(ev.date);
      if (b) b.interestRecovered += Number(ev.interest || 0);
    });

    expenditures.forEach(exp => {
      if (!inRange(exp.date)) return;
      const b = ensureBucket(exp.date);
      if (b) b.totalCompanyExpenses += Number(exp.amount || 0);
    });

    const filteredBadDebtRecords = badDebtRecords.filter(bd => inRange(bd.recognizedDate));
    filteredBadDebtRecords.forEach(bd => {
      const b = ensureBucket(bd.recognizedDate);
      if (b) b.badDebtLosses += Number(bd.amount || 0);
    });

    const rows = Array.from(bucketMap.values())
      .map(r => ({
        ...r,
        netProfit: r.interestRecovered - r.totalCompanyExpenses - r.badDebtLosses,
      }))
      .sort((a, b) => b.periodKey.localeCompare(a.periodKey));

    const summary = rows.reduce(
      (acc, r) => {
        acc.totalInterestRecovered += r.interestRecovered;
        acc.totalCompanyExpenses += r.totalCompanyExpenses;
        acc.badDebtLosses += r.badDebtLosses;
        acc.netProfit += r.netProfit;
        return acc;
      },
      {
        totalInterestRecovered: 0,
        totalCompanyExpenses: 0,
        badDebtLosses: 0,
        netProfit: 0,
      }
    );

    return {
      periodType: validPeriodType,
      financialYear,
      startDate,
      endDate,
      availableFinancialYears,
      summary,
      rows,
      badDebtRecords: filteredBadDebtRecords,
      history,
    };
  }

  addCapitalRecord({ date, type = 'Infusion', amount, source = 'Owner Capital', notes = '' }) {
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new Error('Capital amount must be greater than 0.');
    }
    const cleanDate = date || new Date().toISOString().slice(0, 10);
    const financialYear = this.getFinancialYearFromDate(cleanDate);
    if (!financialYear) throw new Error('Invalid date.');

    if (!Array.isArray(this.state.capitalRecords)) this.state.capitalRecords = [];
    const record = {
      id: `CAP-${Date.now().toString().slice(-6)}`,
      date: cleanDate,
      financialYear,
      type,
      amount: numAmount,
      source: (source || '').trim() || 'Owner Capital',
      notes: (notes || '').trim(),
      recordedBy: 'Administrator',
    };
    this.state.capitalRecords.unshift(record);
    this.logAudit({
      user: 'Administrator',
      role: 'Administrator',
      action: 'CAPITAL_RECORD_ADDED',
      entity: record.id,
      details: `${type} ₹${numAmount.toLocaleString('en-IN')} (${record.source})`,
    });
    this.saveState();
    this.syncMutation('POST', '/api/admin/capital', {
      date: record.date,
      type: record.type,
      amount: record.amount,
      source: record.source,
      notes: record.notes,
    });
    return record;
  }

  deleteCapitalRecord(id) {
    if (!Array.isArray(this.state.capitalRecords)) return;
    this.state.capitalRecords = this.state.capitalRecords.filter(c => c.id !== id);
    this.saveState();
    this.syncMutation('DELETE', `/api/admin/capital/${id}`);
  }

  addBadDebtRecord({ loanId, recognizedDate, amount, reason }) {
    const numAmount = Number(amount);
    if (!loanId) throw new Error('Loan ID is required.');
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new Error('Bad debt amount must be greater than 0.');
    }
    const cleanReason = (reason || '').trim();
    if (cleanReason.length < 2) throw new Error('Reason is required.');

    if (!Array.isArray(this.state.badDebtRecords)) this.state.badDebtRecords = [];
    if (this.state.badDebtRecords.some(b => b.loanId === loanId)) {
      throw new Error(`Bad debt already recognized for loan ${loanId}.`);
    }
    const loan = (this.state.loans || []).find(l => l.id === loanId || l.loanId === loanId);
    if (!loan) throw new Error(`Loan ${loanId} not found.`);

    const cleanDate = recognizedDate || new Date().toISOString().slice(0, 10);
    const record = {
      id: `BD-${Date.now().toString().slice(-6)}`,
      loanId,
      clientId: loan.clientId,
      recognizedDate: cleanDate,
      financialYear: this.getFinancialYearFromDate(cleanDate),
      amount: numAmount,
      reason: cleanReason,
      recordedBy: 'Administrator',
    };
    this.state.badDebtRecords.unshift(record);
    this.logAudit({
      user: 'Administrator',
      role: 'Administrator',
      action: 'BAD_DEBT_RECOGNIZED',
      entity: record.id,
      details: `Loan ${loanId}: ₹${numAmount.toLocaleString('en-IN')} (${cleanReason})`,
    });
    this.saveState();
    this.syncMutation('POST', '/api/admin/bad-debt', {
      loanId: record.loanId,
      recognizedDate: record.recognizedDate,
      amount: record.amount,
      reason: record.reason,
    });
    return record;
  }

  deleteBadDebtRecord(id) {
    if (!Array.isArray(this.state.badDebtRecords)) return;
    this.state.badDebtRecords = this.state.badDebtRecords.filter(b => b.id !== id);
    this.saveState();
    this.syncMutation('DELETE', `/api/admin/bad-debt/${id}`);
  }

  saveFinancialReportSnapshot({ reportType, periodType, periodKey, startDate = '', endDate = '', notes = '' }) {
    if (!Array.isArray(this.state.financialReports)) this.state.financialReports = [];
    let metrics;
    if (reportType === 'ANNUAL_CAPITAL') {
      const cap = this.getAnnualCapitalProfitability({
        financialYear: periodType === 'FY' ? periodKey : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      metrics = {
        startDate: cap.startDate,
        endDate: cap.endDate,
        totalCapital: cap.totalCapital,
        interestRecovered: cap.interestRecovered12M,
        annualInterestReturnPct: cap.annualInterestReturnPct,
        totalCompanyExpenses: 0,
        badDebtLosses: 0,
        netProfit: 0,
      };
    } else {
      const np = this.getNetProfitReport({
        periodType,
        financialYear: periodType === 'FY' ? periodKey : 'ALL',
        startDate,
        endDate,
      });
      const row = np.rows.find(r => r.periodKey === periodKey);
      metrics = {
        startDate,
        endDate,
        totalCapital: 0,
        interestRecovered: row ? row.interestRecovered : np.summary.totalInterestRecovered,
        annualInterestReturnPct: 0,
        totalCompanyExpenses: row ? row.totalCompanyExpenses : np.summary.totalCompanyExpenses,
        badDebtLosses: row ? row.badDebtLosses : np.summary.badDebtLosses,
        netProfit: row ? row.netProfit : np.summary.netProfit,
      };
    }

    const report = {
      id: `REP-${reportType === 'ANNUAL_CAPITAL' ? 'CAP' : 'NP'}-${periodKey}`,
      reportType,
      periodType,
      periodKey,
      ...metrics,
      notes: (notes || '').trim(),
      generatedBy: 'Administrator',
      updatedAt: new Date().toISOString(),
    };

    const idx = this.state.financialReports.findIndex(
      r => r.reportType === reportType && r.periodType === periodType && r.periodKey === periodKey
    );
    if (idx >= 0) this.state.financialReports[idx] = report;
    else this.state.financialReports.unshift(report);

    this.logAudit({
      user: 'Administrator',
      role: 'Administrator',
      action: 'FINANCIAL_REPORT_SAVED',
      entity: report.id,
      details: `Saved ${reportType} (${periodType}: ${periodKey})`,
    });
    this.saveState();
    this.syncMutation('POST', '/api/admin/reports/snapshot', {
      reportType,
      periodType,
      periodKey,
      startDate,
      endDate,
      notes,
    });
    return report;
  }

  calculateNextWeeklyDate(dateStr, daysAhead = 7) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().substring(0, 10);
  }
}

export const store = new StateManager();
