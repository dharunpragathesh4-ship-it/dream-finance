const express = require('express');
const {
  AppSetting,
  Sector,
  LoanCycle,
  Agent,
  Client,
  Loan,
  LoanRequest,
  Receipt,
  NonPayment,
  FollowUpLog,
  ReassignmentHistory,
  AgentQuery,
  AuditLog,
  Expenditure,
  BalanceLog,
  CapitalRecord,
  BadDebtRecord,
  FinancialReport,
  ForeclosureRecord,
} = require('../models');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Retrieves all frontend collections from MongoDB formatted for the React store
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const isClient = req.user.role === 'client';
    const isAgent = req.user.role === 'agent';

    const loanFilter = isClient
      ? { clientId: req.user.profileId }
      : isAgent
        ? { agentId: req.user.profileId }
        : {};

    const receiptFilter = isClient
      ? { clientId: req.user.profileId }
      : isAgent
        ? { agentId: req.user.profileId }
        : {};

    const [
      settingsDoc,
      sectorDocs,
      cycleDocs,
      agentDocs,
      clientDocs,
      loanDocs,
      requestDocs,
      receiptDocs,
      nonPaymentDocs,
      followUpDocs,
      reassignmentDocs,
      queryDocs,
      auditDocs,
      expenditureDocs,
      balanceLogDocs,
      capitalDocs,
      badDebtDocs,
      financialReportDocs,
      foreclosureDocs,
    ] = await Promise.all([
      AppSetting.findOne({ key: 'default' }).lean(),
      Sector.find().sort({ sectorId: 1 }).lean(),
      LoanCycle.find({ active: true }).sort({ cycleId: 1 }).lean(),
      Agent.find().sort({ agentId: 1 }).lean(),
      isClient ? Client.find({ clientId: req.user.profileId }).lean() : Client.find().sort({ clientId: 1 }).lean(),
      Loan.find(loanFilter).sort({ loanId: 1 }).lean(),
      isClient
        ? Promise.resolve([])
        : LoanRequest.find(isAgent ? { agentId: req.user.profileId } : {}).sort({ createdAt: -1 }).lean(),
      Receipt.find(receiptFilter).sort({ collectedDate: -1 }).lean(),
      isClient ? Promise.resolve([]) : NonPayment.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      isClient ? Promise.resolve([]) : FollowUpLog.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      req.user.role === 'admin' ? ReassignmentHistory.find().lean() : Promise.resolve([]),
      isClient ? Promise.resolve([]) : AgentQuery.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      req.user.role === 'admin' ? AuditLog.find().sort({ createdAt: -1 }).limit(100).lean() : Promise.resolve([]),
      isClient
        ? Promise.resolve([])
        : Expenditure.find(isAgent ? { agentId: req.user.profileId } : {}).sort({ date: -1, createdAt: -1 }).lean(),
      req.user.role === 'admin' ? BalanceLog.find().sort({ month: -1 }).lean() : Promise.resolve([]),
      req.user.role === 'admin' ? CapitalRecord.find().sort({ date: -1, createdAt: -1 }).lean() : Promise.resolve([]),
      req.user.role === 'admin' ? BadDebtRecord.find().sort({ recognizedDate: -1, createdAt: -1 }).lean() : Promise.resolve([]),
      req.user.role === 'admin' ? FinancialReport.find().sort({ periodKey: -1, createdAt: -1 }).lean() : Promise.resolve([]),
      isClient ? Promise.resolve([]) : ForeclosureRecord.find(isAgent ? { agentId: req.user.profileId } : {}).sort({ foreclosedDate: -1 }).lean(),
    ]);

    const clientMap = new Map(clientDocs.map(c => [c.clientId, c]));
    const agentMap = new Map(agentDocs.map(a => [a.agentId, a]));
    const cycleMap = new Map(cycleDocs.map(c => [c.cycleId, c]));
    const sectorMap = new Map(sectorDocs.map(s => [s.sectorId, s]));

    const sectors = sectorDocs.map(s => ({
      id: s.sectorId,
      name: s.name,
      locality: s.locality,
      collectionDays: s.collectionDays || [],
      defaultAgentId: s.defaultAgentId,
    }));

    const loanCycles = cycleDocs.map(c => ({
      id: c.cycleId,
      name: c.name,
      principal: c.principal,
      interest: c.interest,
      totalRepayable: c.principal + c.interest,
      tenureWeeks: c.tenureWeeks,
      weeklyEmi: c.weeklyEmi,
      principalPerWeek: Math.round((c.weeklyEmi * c.principal) / (c.principal + c.interest || 1)),
      interestPerWeek: Math.max(0, c.weeklyEmi - Math.round((c.weeklyEmi * c.principal) / (c.principal + c.interest || 1))),
      description: c.description || '',
    }));

    const agents = agentDocs.map(a => ({
      id: a.agentId,
      name: a.name,
      mobile: a.mobile,
      email: a.email || '',
      assignedSectors: a.assignedSectors || [],
      status: a.status || 'Active',
      deactivatedReason: a.statusNote || '',
      joinedDate: a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : '2026-07-01',
      totalCollections: a.lifetimeCollections || 0,
      collectionsToday: 0,
      avatar: '',
    }));

    const clients = clientDocs.map(c => ({
      id: c.clientId,
      name: c.name,
      mobile: c.mobile,
      address: c.address || '',
      sectorId: c.sectorId,
      referredByAgentId: c.referredByAgentId,
      occupation: c.occupation || '',
      kycStatus: c.kycVerified ? 'Verified' : 'Pending',
      consentWhatsApp: true,
      avatar: '',
    }));

    const loans = loanDocs.map(l => {
      const client = clientMap.get(l.clientId);
      const agent = agentMap.get(l.agentId);
      const cycle = cycleMap.get(l.cycleId);
      const totalRepayable = l.totalPayable || l.principal + l.interest;
      const weeksCount = Number(l.tenureWeeks || (l.schedule || []).length || 1);
      const principalPerWeek = totalRepayable > 0 ? Math.round((l.weeklyEmi * l.principal) / totalRepayable) : 0;
      const interestPerWeek = Math.max(0, l.weeklyEmi - principalPerWeek);
      const pBase = Math.floor(l.principal / weeksCount);
      const pRem = l.principal - pBase * weeksCount;

      const schedule = (l.schedule || []).map((s, idx) => {
        const emiAmt = Number(s.amountDue || l.weeklyEmi || 0);
        const instPrincipal = idx < weeksCount ? pBase + (idx < pRem ? 1 : 0) : principalPerWeek;
        const instInterest = Math.max(0, emiAmt - instPrincipal);
        return {
          week: s.weekNumber,
          dueDate: s.dueDate,
          amount: s.amountDue,
          emi: s.amountDue,
          principal: instPrincipal,
          interest: instInterest,
          paidAmount: s.paidAmount || 0,
          status:
            s.status === 'Overdue'
              ? 'Missed'
              : s.status === 'Due'
                ? 'Due Today'
                : s.status,
          paidDate: s.paidDate || null,
          receiptNo: s.receiptNo || null,
          missedReason: s.missedReason || null,
        };
      });

      const paidWeeks = schedule.filter(s => s.status === 'Paid').length;
      const nextInst = schedule.find(s => s.status !== 'Paid');

      return {
        id: l.loanId,
        clientId: l.clientId,
        clientName: client?.name || l.clientId,
        cycleId: l.cycleId,
        cycleName: cycle?.name || l.cycleId,
        principal: l.principal,
        interest: l.interest,
        totalRepayable,
        tenureWeeks: l.tenureWeeks,
        weeklyEmi: l.weeklyEmi,
        principalPerWeek,
        interestPerWeek,
        disbursedDate: l.disbursedDate,
        disbursementMode: l.disbursementMode,
        disbursementRef: l.disbursementRef,
        sectorId: l.sectorId,
        agentId: l.agentId,
        agentName: agent?.name || l.agentId,
        status: l.status || 'Active',
        closureDate: l.closureDate || (l.status === 'Closed' ? (schedule.filter(s => s.status === 'Paid').slice(-1)[0]?.paidDate || l.disbursedDate) : undefined),
        settlementRemarks: l.settlementRemarks || undefined,
        closureCertificateNo: l.closureCertificateNo,
        totalPaidWeeks: paidWeeks,
        totalPaidAmount: l.amountRecovered || 0,
        paidPrincipal: l.principalRecovered || 0,
        paidInterest: l.interestEarned || 0,
        outstandingPrincipal: Math.max(0, l.principal - (l.principalRecovered || 0)),
        outstandingInterest: Math.max(0, l.interest - (l.interestEarned || 0)),
        totalOutstanding: Math.max(0, totalRepayable - (l.amountRecovered || 0)),
        currentWeekNumber: nextInst ? nextInst.week : l.tenureWeeks,
        nextCollectionDate: nextInst ? nextInst.dueDate : l.disbursedDate,
        schedule,
      };
    });

    const pendingLoanRequests = requestDocs.map(r => {
      const cycle = cycleMap.get(r.cycleId);
      const sector = sectorMap.get(r.sectorId);
      const agent = agentMap.get(r.agentId);
      return {
        id: r.requestId,
        clientId: r.requestId,
        clientName: r.clientData?.name || '',
        mobile: r.clientData?.mobile || '',
        sectorId: r.sectorId,
        sectorName: sector?.name || r.sectorId,
        agentId: r.agentId,
        agentName: agent?.name || r.agentId,
        cycleId: r.cycleId,
        cycleName: cycle?.name || r.cycleId,
        principal: r.principal || cycle?.principal || 0,
        tenureWeeks: cycle?.tenureWeeks || 20,
        weeklyEmi: cycle?.weeklyEmi || 875,
        requestDate: r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : '',
        status: r.status === 'Pending' ? 'Pending Approval' : r.status,
        disbursementMode: r.disbursementMode || '',
        acceptedDate: r.acceptedDate || '',
        agentDisbursedDate: r.agentDisbursedDate || '',
        disbursementNote: r.disbursementNote || '',
        disbursementVerificationMessage: r.disbursementVerificationMessage || '',
        checklist: r.checklist || {},
        kycVerification: { documentStatus: 'Verified (Offline)' },
        inPersonVisit: {
          visitDate: r.visit?.visitedAt ? new Date(r.visit.visitedAt).toISOString().slice(0, 10) : '',
          agentRecommendation: r.visit?.fieldNote || '',
        },
      };
    });

    const receipts = receiptDocs.map(r => {
      const client = clientMap.get(r.clientId);
      const sector = sectorMap.get(r.sectorId);
      const agent = agentMap.get(r.agentId);
      return {
        receiptNumber: r.receiptNo,
        loanId: r.loanId,
        clientId: r.clientId,
        clientName: client?.name || r.clientId,
        clientMobile: client?.mobile || '',
        sectorName: sector?.name || r.sectorId,
        weekNumber: r.weekNumber,
        amount: r.amount,
        principalPart: r.principalComponent,
        interestPart: r.interestComponent,
        paymentDate: r.collectedDate,
        mode: r.mode,
        denominations: r.denominations || {},
        referenceId: r.referenceId || '',
        agentId: r.agentId,
        agentName: agent?.name || r.agentId,
        agentAcknowledged: true,
        whatsappStatus: 'Sent',
      };
    });

    const nonPayments = nonPaymentDocs.map(n => ({
      id: n.nonPaymentId,
      date: n.followUpDate,
      loanId: n.loanId,
      clientId: n.clientId,
      agentId: n.agentId,
      weekNumber: n.weekNumber,
      reason: n.reason,
      followUpDate: n.followUpDate,
      remarks: n.remarks || '',
    }));

    const followUpLogs = followUpDocs.map(f => ({
      id: f.logId,
      date: f.createdAt ? new Date(f.createdAt).toISOString().slice(0, 10) : '',
      agentId: f.agentId,
      clientId: f.clientId,
      loanId: f.loanId,
      type: f.type,
      outcome: f.outcome,
      reasonCode: f.reasonCode || 'None',
    }));

    const agentQueryLog = queryDocs.map(q => ({
      id: q.queryId,
      date: q.createdAt ? new Date(q.createdAt).toISOString().slice(0, 10) : '',
      agentId: q.agentId,
      clientId: q.clientId,
      loanId: q.loanId,
      borrowerName: q.borrowerName,
      issue: q.issue,
      agentResponse: q.agentResponse || '',
      actionPlan: q.actionPlan || '',
      adminRemark: q.adminRemark || '',
      status: q.status,
      deadlineDate: '',
    }));

    const expenditures = expenditureDocs.map(e => ({
      id: e.expenseId,
      date: e.date,
      category: e.category,
      description: e.description || '',
      mode: e.mode || 'Cash',
      amount: e.amount,
      agentId: e.agentId || 'ADMIN',
      submittedBy: e.submittedBy || 'Administrator',
    }));

    const balanceLogs = balanceLogDocs.map(b => ({
      id: b.balanceLogId,
      month: b.month,
      monthlyInterestRecovered: b.monthlyInterestRecovered,
      totalMonthlyExpenses: b.totalMonthlyExpenses,
      netBalance: b.netBalance,
      notes: b.notes || '',
      recordedBy: b.recordedBy || 'Administrator',
      updatedAt: b.updatedAt,
    }));

    const capitalRecords = capitalDocs.map(c => ({
      id: c.capitalId,
      date: c.date,
      financialYear: c.financialYear,
      type: c.type,
      amount: c.amount,
      source: c.source || 'Owner Capital',
      notes: c.notes || '',
      recordedBy: c.recordedBy || 'Administrator',
    }));

    const badDebtRecords = badDebtDocs.map(b => ({
      id: b.badDebtId,
      loanId: b.loanId,
      clientId: b.clientId,
      recognizedDate: b.recognizedDate,
      financialYear: b.financialYear,
      amount: b.amount,
      reason: b.reason,
      recordedBy: b.recordedBy || 'Administrator',
    }));

    const financialReports = financialReportDocs.map(r => ({
      id: r.reportId,
      reportType: r.reportType,
      periodType: r.periodType,
      periodKey: r.periodKey,
      startDate: r.startDate,
      endDate: r.endDate,
      totalCapital: r.totalCapital,
      interestRecovered: r.interestRecovered,
      annualInterestReturnPct: r.annualInterestReturnPct,
      totalCompanyExpenses: r.totalCompanyExpenses,
      badDebtLosses: r.badDebtLosses,
      netProfit: r.netProfit,
      notes: r.notes || '',
      generatedBy: r.generatedBy || 'Administrator',
      updatedAt: r.updatedAt,
    }));

    res.json({
      settings: settingsDoc || {},
      sectors,
      loanCycles,
      agents,
      clients,
      loans,
      pendingLoanRequests,
      receipts,
      nonPayments,
      followUpLogs,
      reassignmentHistory: reassignmentDocs,
      agentQueryLog,
      auditLog: auditDocs,
      expenditures,
      balanceLogs,
      capitalRecords,
      badDebtRecords,
      financialReports,
      foreclosureRecords: foreclosureDocs,
    });
  })
);

module.exports = router;
