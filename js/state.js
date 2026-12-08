// Dream Finance System - Central Reactive State Store & Business Logic

class StateManager {
  constructor() {
    this.STORAGE_KEY = 'DREAM_FINANCE_STATE_V3';
    this.state = this.loadState();
    this.subscribers = [];
    this.initSchedulesIfNeeded();
  }

  loadState() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.sectors)) {
          parsed.sectors.forEach(s => { if (s.name === 'Pamban Fishing Village') s.name = 'Pamban'; });
        }
        if (parsed && Array.isArray(parsed.receipts)) {
          parsed.receipts.forEach(r => { if (r.sectorName === 'Pamban Fishing Village') r.sectorName = 'Pamban'; });
        }
        if (parsed && Array.isArray(parsed.loanRequests)) {
          parsed.loanRequests.forEach(r => { if (r.sectorName === 'Pamban Fishing Village') r.sectorName = 'Pamban'; });
        }
        if (!Array.isArray(parsed.followUpLogs)) parsed.followUpLogs = JSON.parse(JSON.stringify(INITIAL_DATA.followUpLogs || []));
        if (!Array.isArray(parsed.reassignmentHistory)) parsed.reassignmentHistory = JSON.parse(JSON.stringify(INITIAL_DATA.reassignmentHistory || []));
        if (!Array.isArray(parsed.agentQueryLog)) parsed.agentQueryLog = JSON.parse(JSON.stringify(INITIAL_DATA.agentQueryLog || []));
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

  // Populate empty schedules for remaining demo loans
  initSchedulesIfNeeded() {
    let modified = false;
    this.state.loans.forEach(loan => {
      if (!loan.schedule || loan.schedule.length === 0) {
        loan.schedule = this.generateScheduleForLoan(loan);
        modified = true;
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
        status: status,
        paidDate: paidDate,
        receiptNo: receiptNo,
        mode: mode,
        refId: refId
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
      if (inst.status === 'Paid') {
        paidPrincipal += Number(inst.principal);
        paidInterest += Number(inst.interest);
        totalPaidWeeks++;
      }
    });

    loan.totalPaidWeeks = totalPaidWeeks;
    loan.paidPrincipal = paidPrincipal;
    loan.paidInterest = paidInterest;
    loan.totalPaidAmount = paidPrincipal + paidInterest;

    // Outstanding computed from schedule and recorded payments - immutable formula
    loan.outstandingPrincipal = Math.max(0, loan.principal - paidPrincipal);
    loan.outstandingInterest = Math.max(0, loan.interest - paidInterest);
    loan.totalOutstanding = loan.outstandingPrincipal + loan.outstandingInterest;

    if (loan.totalPaidWeeks >= loan.tenureWeeks && loan.totalOutstanding === 0) {
      loan.status = 'Closed';
      if (!loan.closureCertificateNo) {
        loan.closureCertificateNo = `DFC-CLS-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      }
    }
  }

  // --- ACTIONS ---

  // 1. Record EMI Collection by Agent
  recordCollection({ loanId, weekNumber, mode, denominations, referenceId, agentId, notes }) {
    const loan = this.state.loans.find(l => l.id === loanId);
    if (!loan) throw new Error("Loan not found");

    const inst = loan.schedule.find(s => s.week === Number(weekNumber));
    if (!inst) throw new Error("Installment not found");

    if (inst.status === 'Paid') {
      throw new Error("This EMI installment has already been paid and acknowledged.");
    }

    const client = this.state.clients.find(c => c.id === loan.clientId) || { name: loan.clientName, mobile: "9876543210" };
    const agent = this.state.agents.find(a => a.id === agentId) || { name: "Collection Agent", id: agentId };
    const sector = this.state.sectors.find(s => s.id === loan.sectorId) || { name: "Rameswaram Centre" };

    const receiptSeq = (this.state.receipts.length + 1045);
    const receiptNumber = `DFC-REC-2026-${String(receiptSeq).padStart(4, '0')}`;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    // Update schedule
    inst.status = 'Paid';
    inst.paidDate = nowStr.substring(0, 10);
    inst.receiptNo = receiptNumber;
    inst.mode = mode;
    inst.refId = referenceId || (mode === 'Cash' ? `CASH-${receiptSeq}` : `TXN-${receiptSeq}`);
    inst.denominations = mode === 'Cash' ? denominations : null;

    // Recalculate loan
    this.recalculateLoan(loan);

    // Create Receipt Record
    const receipt = {
      receiptNumber: receiptNumber,
      loanId: loan.id,
      clientId: client.id,
      clientName: client.name,
      clientMobile: client.mobile,
      sectorName: sector.name,
      weekNumber: inst.week,
      amount: inst.emi,
      principalPart: inst.principal,
      interestPart: inst.interest,
      paymentDate: nowStr,
      mode: mode,
      denominations: mode === 'Cash' ? denominations : null,
      referenceId: inst.refId,
      agentId: agent.id,
      agentName: agent.name,
      agentAcknowledged: true,
      whatsappStatus: `Delivered to +91 ${client.mobile}`
    };
    this.state.receipts.unshift(receipt);

    // Update agent stats
    agent.totalCollections = (agent.totalCollections || 0) + inst.emi;
    agent.collectionsToday = (agent.collectionsToday || 0) + inst.emi;

    // Audit Log
    this.logAudit({
      user: `${agent.name} (${agent.id})`,
      role: "Collection Agent",
      action: "COLLECTION_RECORDED",
      entity: `Loan ${loan.id} / Week ${inst.week}`,
      details: `Collected ₹${inst.emi} via ${mode}. Ref: ${inst.refId}. Receipt #${receiptNumber} generated.`
    });

    this.saveState();
    return receipt;
  }

  // 2. Record Non-Payment / Failure by Agent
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
      reason: reason,
      followUpDate: followUpDate,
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
    return npRecord;
  }

  // 3. Submit New Loan Request by Agent (3-Step Checklist + KYC + Visit)
  submitLoanRequest({ clientData, checklist, kyc, visit, agentId }) {
    const agent = this.state.agents.find(a => a.id === agentId) || { name: "Collection Agent", id: agentId };
    const cycle = this.state.loanCycles.find(c => c.id === clientData.cycleId);
    const sector = this.state.sectors.find(s => s.id === clientData.sectorId);

    // Create or find client
    let client = this.state.clients.find(c => c.aadhaarNo === clientData.aadhaarNo || c.mobile === clientData.mobile);
    if (!client) {
      client = {
        id: `CLI-${this.state.clients.length + 105}`,
        name: clientData.name,
        mobile: clientData.mobile,
        aadhaarNo: clientData.aadhaarNo,
        address: clientData.address,
        sectorId: clientData.sectorId,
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
      principal: cycle.principal,
      tenureWeeks: cycle.tenureWeeks,
      weeklyEmi: cycle.weeklyEmi,
      requestDate: new Date().toISOString().substring(0, 10),
      status: "Pending Approval",
      checklist: checklist,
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
    return newRequest;
  }

  // 4. Approve Loan Request by Administrator
  approveLoanRequest(requestId, disbursementMode = "Direct Bank Transfer", disbursementRef = "NEFT-RMS-8921") {
    const reqIndex = this.state.pendingLoanRequests.findIndex(r => r.id === requestId);
    if (reqIndex === -1) throw new Error("Request not found");
    const req = this.state.pendingLoanRequests[reqIndex];

    const cycle = this.state.loanCycles.find(c => c.id === req.cycleId);
    const newLoanId = `LN-2026-${String(this.state.loans.length + 5).padStart(3, '0')}`;
    const todayStr = new Date().toISOString().substring(0, 10);

    const newLoan = {
      id: newLoanId,
      clientId: req.clientId,
      clientName: req.clientName,
      cycleId: cycle.id,
      cycleName: cycle.name,
      principal: cycle.principal,
      interest: cycle.interest,
      totalRepayable: cycle.totalRepayable,
      tenureWeeks: cycle.tenureWeeks,
      weeklyEmi: cycle.weeklyEmi,
      principalPerWeek: cycle.principalPerWeek,
      interestPerWeek: cycle.interestPerWeek,
      disbursedDate: todayStr,
      disbursementMode: disbursementMode,
      disbursementRef: disbursementRef,
      sectorId: req.sectorId,
      agentId: req.agentId,
      agentName: req.agentName,
      status: "Active",
      totalPaidWeeks: 0,
      totalPaidAmount: 0,
      paidPrincipal: 0,
      paidInterest: 0,
      outstandingPrincipal: cycle.principal,
      outstandingInterest: cycle.interest,
      totalOutstanding: cycle.totalRepayable,
      nextCollectionDate: this.calculateNextWeeklyDate(todayStr, 7),
      currentWeekNumber: 1,
      schedule: []
    };

    // Generate schedule
    newLoan.schedule = this.generateScheduleForLoan(newLoan);
    // Mark week 1 as Due Today
    if (newLoan.schedule[0]) {
      newLoan.schedule[0].status = "Due Today";
    }

    this.state.loans.unshift(newLoan);

    // Update client
    const client = this.state.clients.find(c => c.id === req.clientId);
    if (client) {
      client.activeLoanId = newLoanId;
    }

    // Remove or update request
    this.state.pendingLoanRequests.splice(reqIndex, 1);

    this.logAudit({
      user: "Administrator",
      role: "Administrator",
      action: "LOAN_APPROVED_AND_DISBURSED",
      entity: `Loan ${newLoanId} (Req: ${requestId})`,
      details: `Approved & disbursed ₹${cycle.principal} to ${req.clientName}. Mode: ${disbursementMode}, Ref: ${disbursementRef}. Schedule generated.`
    });

    this.saveState();
    return newLoan;
  }

  // 5. Reject Loan Request by Administrator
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
    return req;
  }

  // 6. Add Collection Agent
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
    return newAgent;
  }

  // 7. Toggle Agent Deactivation / Activation (Preserving records)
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
    return agent;
  }

  // 8. Add Sector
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
    return newSector;
  }

  // 9. Add Loan Cycle
  addLoanCycle({ name, principal, interest, tenureWeeks, description }) {
    const p = Number(principal);
    const i = Number(interest);
    const weeks = Number(tenureWeeks);
    const total = p + i;
    const weeklyEmi = Math.round(total / weeks);
    const principalPerWeek = Math.round(p / weeks);
    const interestPerWeek = Math.round(i / weeks);

    const newCycle = {
      id: `CYCLE-${String.fromCharCode(65 + this.state.loanCycles.length)}`,
      name,
      principal: p,
      interest: i,
      totalRepayable: total,
      tenureWeeks: weeks,
      weeklyEmi,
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
      details: `Created ${name} for ₹${p} over ${weeks} weeks (Weekly EMI ₹${weeklyEmi}).`
    });

    this.saveState();
    return newCycle;
  }

  // --- REPORT GENERATION HELPERS ---

  // Weekly Financial Collection Report (By Cycle) as mandated by Section 3.3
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
              if (inst.status === 'Paid') {
                principalCollected += Number(inst.principal);
                interestCollected += Number(inst.interest);
                totalEmiCollected += Number(inst.emi);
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

  // Monthly & Overall Company Financial Report (Active + Closed Accounts)
  getMonthlyFinancialReport(selectedMonth = null) {
    return this.getCompanyFinancialReport(selectedMonth);
  }

  getCompanyFinancialReport(selectedMonth = null) {
    const getLoanPaidMetrics = (loan) => {
      if (loan.schedule && loan.schedule.length > 0) {
        let p = 0;
        let i = 0;
        let paidWeeks = 0;
        loan.schedule.forEach(inst => {
          if (inst.status === 'Paid') {
            p += Number(inst.principal || 0);
            i += Number(inst.interest || 0);
            paidWeeks++;
          }
        });
        return {
          principalCollected: p,
          interestCollected: i,
          totalCollected: p + i,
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

    // 1. Overall Company Cycle-Wise Breakdown (Active + Closed)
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
      grandTotalOutstanding: 0
    };
    overall.grandTotalOutstanding = overall.totalOutstandingPrincipal + overall.totalOutstandingInterest;

    // 2. Closed Accounts Register (with client & centre metadata)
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

    // 3. Monthly Breakdown (Active EMI schedules + Closed settlements + Disbursements)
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
          closedCount: 0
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
          if (inst.status === 'Paid' && inst.paidDate) {
            const m = ensureMonth(inst.paidDate);
            if (m) {
              const p = Number(inst.principal || 0);
              const i = Number(inst.interest || 0);
              if (loan.status === 'Closed') {
                m.closedPrincipal += p;
                m.closedInterest += i;
              } else {
                m.activePrincipal += p;
                m.activeInterest += i;
              }
              m.totalPrincipal += p;
              m.totalInterest += i;
              m.totalCollected += p + i;
              m.installmentsCount++;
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
      closedCount: 0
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
            if (inst.status === 'Paid' && inst.paidDate && inst.paidDate.slice(0, 7) === activeMonthKey) {
              principalCollected += Number(inst.principal || 0);
              interestCollected += Number(inst.interest || 0);
              installmentsCount++;
              hadMonthActivity = true;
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
      closedAccounts,
      monthlyHistory,
      availableMonths,
      selectedMonth: activeMonthKey,
      currentMonth,
      currentMonthCycles
    };
  }

  // Active Clients Report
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

  // Daily Cash Reconciliation per Agent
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

  // Audit Logging helper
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
    // Keep max 150 entries
    if (this.state.auditLog.length > 150) {
      this.state.auditLog.pop();
    }
  }

  // Agent Referral Performance & Accountability Report
  getAgentReferralReport(agentId) {
    const agent = this.state.agents.find(a => a.id === agentId);
    if (!agent) return null;

    const refDateStr = '2026-12-08';
    const refDate = new Date(refDateStr);
    const msPerDay = 86400000;

    const sectorMap = {};
    (this.state.sectors || []).forEach(s => { sectorMap[s.id] = s.name; });

    const assignedCentreNames = (agent.assignedSectors || []).map(id => sectorMap[id] || id);

    // Permanent borrower-to-agent referral link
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

    // Fairness: Centre average comparison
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
    return q;
  }

  calculateNextWeeklyDate(dateStr, daysAhead = 7) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().substring(0, 10);
  }
}

// Global state instance
const store = new StateManager();
