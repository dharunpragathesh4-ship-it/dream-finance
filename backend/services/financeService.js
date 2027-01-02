const mongoose = require('mongoose');
const { randomUUID: uuidv4 } = require('crypto');

function generateEntityId(prefix) {
  return `${prefix}-${uuidv4().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
}

async function allocateUniqueClosureCertificateNo(year, session) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `DFC-CLS-${year}-${uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    const query = Loan.exists({ closureCertificateNo: candidate });
    const exists = session ? await query.session(session) : await query;
    if (!exists) return candidate;
  }
  throw new AppError('Unable to allocate unique closure certificate number', 500);
}
const {
  Loan,
  LoanCycle,
  LoanRequest,
  Client,
  Receipt,
  Agent,
  AuditLog,
  Expenditure,
  BalanceLog,
  CapitalRecord,
  BadDebtRecord,
  FinancialReport,
  ForeclosureRecord,
} = require('../models');
const { AppError } = require('../middleware/errorHandler');

function generateSchedule(disbursedDate, tenureWeeks, weeklyEmi) {
  const schedule = [];
  const baseDate = new Date(disbursedDate);

  for (let week = 1; week <= tenureWeeks; week += 1) {
    const due = new Date(baseDate);
    due.setDate(due.getDate() + week * 7);
    schedule.push({
      weekNumber: week,
      dueDate: due.toISOString().split('T')[0],
      amountDue: weeklyEmi,
      status: week === 1 ? 'Due' : 'Upcoming',
      paidDate: null,
      receiptNo: null,
    });
  }

  return schedule;
}

function allocateCollectionPayment({ loan, slot, amount }) {
  const weeksCount = Number(loan.tenureWeeks || (loan.schedule || []).length || 1);
  const principalTotal = Number(loan.principal || 0);
  const totalPayable = Number(loan.totalPayable || principalTotal + Number(loan.interest || 0));
  const pBase = Math.floor(principalTotal / weeksCount);
  const pRem = principalTotal - pBase * weeksCount;
  const slotIdx = Number(slot.weekNumber || 1) - 1;
  const emiTotal = Number(slot.amountDue || loan.weeklyEmi || amount || 0);

  const instPrincipal =
    slotIdx >= 0 && slotIdx < weeksCount
      ? pBase + (slotIdx < pRem ? 1 : 0)
      : emiTotal > 0 && totalPayable > 0
        ? Math.round((emiTotal * principalTotal) / totalPayable)
        : 0;

  const remainingPrincipal = Math.max(0, principalTotal - Number(loan.principalRecovered || 0));
  const isFinalSettlement = Number(loan.amountRecovered || 0) + amount >= totalPayable;
  const rawPrincipal = emiTotal > 0 ? Math.round((amount * instPrincipal) / emiTotal) : 0;
  const principalComponent = isFinalSettlement
    ? remainingPrincipal
    : Math.min(remainingPrincipal, rawPrincipal);
  const interestComponent = Math.max(0, amount - principalComponent);

  return { principalComponent, interestComponent };
}

async function recordCollection({ loanId, weekNumber, mode, amount: requestedAmount, denominations, referenceId, idempotencyKey, actor }) {
  if (idempotencyKey) {
    const existingReceipt = await Receipt.findOne({ idempotencyKey }).lean();
    if (existingReceipt) {
      return { receipt: existingReceipt, duplicate: true };
    }
  }

  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      const loan = await Loan.findOne({ loanId }).session(session);
      if (!loan) throw new AppError('Loan not found', 404);
      if (loan.status === 'Closed') throw new AppError('Loan is already closed', 400);

      if (actor.role === 'agent' && actor.profileId && loan.agentId !== actor.profileId) {
        throw new AppError('Agents can only collect on their assigned loans', 403);
      }

      const slot = loan.schedule.find((s) => s.weekNumber === weekNumber);
      if (!slot) throw new AppError('Installment week not found', 404);
      if (slot.status === 'Paid') throw new AppError('Installment already paid', 409);

      const remainingDue = Math.max(0, slot.amountDue - Number(slot.paidAmount || 0));
      if (remainingDue <= 0) throw new AppError('No remaining balance on this installment', 400);

      const amount = requestedAmount != null
        ? Math.min(remainingDue, Math.max(1, Number(requestedAmount)))
        : remainingDue;
      const { principalComponent, interestComponent } = allocateCollectionPayment({ loan, slot, amount });

      const today = new Date().toISOString().split('T')[0];
      const receiptNo = `RCP-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;

      const newPaidAmount = Number(slot.paidAmount || 0) + amount;
      slot.paidAmount = newPaidAmount;
      slot.status = newPaidAmount >= slot.amountDue ? 'Paid' : 'Partial';
      slot.paidDate = today;
      slot.receiptNo = receiptNo;

      loan.amountRecovered += amount;
      loan.principalRecovered += principalComponent;
      loan.interestEarned += interestComponent;

      if (loan.schedule.every((s) => s.status === 'Paid')) {
        loan.status = 'Closed';
        loan.closureDate = today;
        if (!loan.closureCertificateNo) {
          loan.closureCertificateNo = await allocateUniqueClosureCertificateNo(today.slice(0, 4), session);
        }
      }

      await loan.save({ session });

      const [receipt] = await Receipt.create(
        [
          {
            receiptNo,
            idempotencyKey: idempotencyKey || undefined,
            loanId: loan.loanId,
            clientId: loan.clientId,
            agentId: actor.profileId || loan.agentId,
            sectorId: loan.sectorId,
            cycleId: loan.cycleId,
            weekNumber,
            amount,
            principalComponent,
            interestComponent,
            mode,
            denominations: denominations || {},
            referenceId: referenceId || '',
            collectedDate: today,
          },
        ],
        { session }
      );

      await Agent.updateOne(
        { agentId: actor.profileId || loan.agentId },
        { $inc: { lifetimeCollections: amount } },
        { session }
      );

      await AuditLog.create(
        [
          {
            user: actor.name,
            role: actor.role,
            action: 'EMI_COLLECTED',
            entity: loan.loanId,
            details: `Week ${weekNumber} (${mode}) ₹${amount} — ${receiptNo}`,
          },
        ],
        { session }
      );

      result = { receipt, loanStatus: loan.status, duplicate: false };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

async function approveLoanRequest({ requestId, disbursementMode, disbursementRef, actor }) {
  const session = await mongoose.startSession();
  let sanctioned = null;

  try {
    await session.withTransaction(async () => {
      const request = await LoanRequest.findOne({ requestId }).session(session);
      if (!request) throw new AppError('Loan request not found', 404);
      if (!['Pending', 'Pending Approval', 'Pending Admin Verification'].includes(request.status)) {
        throw new AppError(`Loan request already ${request.status}`, 409);
      }

      const cycle = await LoanCycle.findOne({ cycleId: request.cycleId }).session(session);
      if (!cycle) throw new AppError('Loan cycle not found', 404);

      const clientId = generateEntityId('CL');
      const loanId = generateEntityId('LN');
      const today = new Date().toISOString().split('T')[0];

      await Client.create(
        [
          {
            clientId,
            name: request.clientData.name,
            mobile: request.clientData.mobile,
            sectorId: request.sectorId,
            address: request.clientData.address,
            occupation: request.clientData.occupation,
            referredByAgentId: request.agentId,
            kycVerified: true,
          },
        ],
        { session }
      );

      const principal = Number(request.principal || cycle.principal);
      const totalPayable = Number(cycle.tenureWeeks * cycle.weeklyEmi);
      const interest = Math.max(0, totalPayable - principal);
      const disbursedDate = request.agentDisbursedDate || today;
      const finalMode = request.disbursementMode || disbursementMode;

      const [loan] = await Loan.create(
        [
          {
            loanId,
            clientId,
            agentId: request.agentId,
            sectorId: request.sectorId,
            cycleId: cycle.cycleId,
            principal,
            interest,
            totalPayable,
            tenureWeeks: cycle.tenureWeeks,
            weeklyEmi: cycle.weeklyEmi,
            disbursedDate,
            disbursementMode: finalMode,
            disbursementRef,
            schedule: generateSchedule(disbursedDate, cycle.tenureWeeks, cycle.weeklyEmi),
          },
        ],
        { session }
      );

      request.status = 'Approved';
      request.disbursementMode = finalMode;
      request.disbursementRef = disbursementRef;
      request.sanctionedLoanId = loanId;
      await request.save({ session });

      await AuditLog.create(
        [
          {
            user: actor.name,
            role: actor.role,
            action: 'LOAN_SANCTIONED',
            entity: loanId,
            details: `Approved ${requestId} for ${request.clientData.name} (₹${cycle.principal})`,
          },
        ],
        { session }
      );

      sanctioned = { request, loan };
    });
  } finally {
    await session.endSession();
  }

  return sanctioned;
}

async function getCompanyPortfolioReport() {
  const rows = await Loan.aggregate([
    {
      $group: {
        _id: '$cycleId',
        activeAccounts: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } },
        closedAccounts: { $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] } },
        totalAccounts: { $sum: 1 },
        disbursed: { $sum: '$principal' },
        principalRecovered: { $sum: '$principalRecovered' },
        interestEarned: { $sum: '$interestEarned' },
        totalRecovered: { $sum: '$amountRecovered' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return rows;
}

async function getCompanyBalanceSheet({ year } = {}) {
  const [loans, expenditures, balanceLogs] = await Promise.all([
    Loan.find({}, 'interest totalPayable schedule status disbursedDate').lean(),
    Expenditure.find({}, 'date amount').lean(),
    BalanceLog.find().sort({ month: -1 }).lean(),
  ]);

  const monthMap = new Map();
  const ensureMonth = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string' || dateStr.length < 7) return null;
    const key = dateStr.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(key)) return null;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        month: key,
        monthlyInterestRecovered: 0,
        totalMonthlyExpenses: 0,
        netBalance: 0,
        expenseCount: 0,
      });
    }
    return monthMap.get(key);
  };

  for (const loan of loans) {
    const interestRatio = loan.totalPayable > 0 ? Number(loan.interest || 0) / Number(loan.totalPayable) : 0;
    if (Array.isArray(loan.schedule) && loan.schedule.length > 0) {
      for (const inst of loan.schedule) {
        if (inst.status === 'Paid' && inst.paidDate) {
          const entry = ensureMonth(inst.paidDate);
          if (entry) {
            const paidAmt = Number(inst.paidAmount || inst.amountDue || 0);
            entry.monthlyInterestRecovered += Math.round(paidAmt * interestRatio);
          }
        }
      }
    } else if (loan.status === 'Closed' && loan.disbursedDate) {
      const entry = ensureMonth(loan.disbursedDate);
      if (entry) {
        entry.monthlyInterestRecovered += Number(loan.interest || 0);
      }
    }
  }

  for (const exp of expenditures) {
    const entry = ensureMonth(exp.date);
    const amt = Number(exp.amount || 0);
    if (entry && Number.isFinite(amt)) {
      entry.totalMonthlyExpenses += amt;
      entry.expenseCount += 1;
    }
  }

  let months = Array.from(monthMap.values())
    .map((m) => ({
      ...m,
      netBalance: m.monthlyInterestRecovered - m.totalMonthlyExpenses,
    }))
    .sort((a, b) => b.month.localeCompare(a.month));

  if (year && /^\d{4}$/.test(String(year))) {
    months = months.filter((m) => m.month.startsWith(String(year)));
  }

  const totals = months.reduce(
    (acc, m) => {
      acc.totalInterestRecovered += m.monthlyInterestRecovered;
      acc.totalCompanyExpenses += m.totalMonthlyExpenses;
      acc.netBalance += m.netBalance;
      if (m.netBalance > 0) acc.profitableMonths += 1;
      return acc;
    },
    {
      totalInterestRecovered: 0,
      totalCompanyExpenses: 0,
      netBalance: 0,
      profitableMonths: 0,
      totalMonths: months.length,
    }
  );

  return { months, totals, balanceLogs };
}

async function upsertBalanceLog({ month, notes = '', actor }) {
  const { months } = await getCompanyBalanceSheet();
  const matched = months.find((m) => m.month === month) || {
    month,
    monthlyInterestRecovered: 0,
    totalMonthlyExpenses: 0,
    netBalance: 0,
  };

  const balanceLogId = `BAL-${month}`;
  const balanceLog = await BalanceLog.findOneAndUpdate(
    { month },
    {
      balanceLogId,
      month,
      monthlyInterestRecovered: matched.monthlyInterestRecovered,
      totalMonthlyExpenses: matched.totalMonthlyExpenses,
      netBalance: matched.netBalance,
      notes,
      recordedBy: actor?.name || 'Administrator',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'BALANCE_LOG_SAVED',
    entity: balanceLogId,
    details: `${month}: Interest ₹${matched.monthlyInterestRecovered} - Expenses ₹${matched.totalMonthlyExpenses} = Net ₹${matched.netBalance}`,
  });

  return balanceLog;
}

function getFinancialYearFromDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || dateStr.length < 7) return '';
  const year = Number(dateStr.slice(0, 4));
  const month = Number(dateStr.slice(5, 7));
  if (!Number.isFinite(year) || !Number.isFinite(month)) return '';
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function getFinancialYearBounds(fy) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(fy || ''));
  if (!match) return null;
  const startYear = Number(match[1]);
  return {
    startDate: `${startYear}-04-01`,
    endDate: `${startYear + 1}-03-31`,
  };
}

function getPeriodKeyFromDate(dateStr, periodType) {
  if (!dateStr || dateStr.length < 7) return null;
  const year = dateStr.slice(0, 4);
  const monthNum = Number(dateStr.slice(5, 7));
  if (periodType === 'Monthly') return dateStr.slice(0, 7);
  if (periodType === 'Quarterly') return `${year}-Q${Math.ceil(monthNum / 3)}`;
  if (periodType === 'Yearly') return year;
  return getFinancialYearFromDate(dateStr);
}

function extractInterestEvents({ receipts = [], loans = [] }) {
  const events = [];
  const seenReceiptNos = new Set();

  for (const r of receipts) {
    const receiptNo = r.receiptNo || r.receiptNumber;
    if (receiptNo) seenReceiptNos.add(receiptNo);
    const date = r.collectedDate || r.date;
    const interest = Number(r.interestComponent ?? r.interestPart ?? r.interestPaid ?? 0);
    if (date && Number.isFinite(interest) && interest > 0) {
      events.push({ date: String(date).slice(0, 10), interest });
    }
  }

  for (const loan of loans) {
    const totalRepay = Number(loan.totalPayable || loan.totalRepayable || 0);
    const interestRatio = totalRepay > 0 ? Number(loan.interest || 0) / totalRepay : 0;

    if (Array.isArray(loan.schedule) && loan.schedule.length > 0) {
      for (const inst of loan.schedule) {
        if ((inst.status === 'Paid' || inst.status === 'Partial' || Number(inst.paidAmount || 0) > 0) && inst.paidDate) {
          if (inst.receiptNo && seenReceiptNos.has(inst.receiptNo)) continue;
          const explicitI = inst.interest != null ? Number(inst.interest) : null;
          const emiVal = Number(inst.amountDue || inst.emi || loan.weeklyEmi || 0);
          const paidAmt = inst.status === 'Paid' ? emiVal : Number(inst.paidAmount || 0);
          const interest = inst.status === 'Paid' && explicitI != null && Number.isFinite(explicitI)
            ? explicitI
            : Math.round(paidAmt * interestRatio);
          if (interest > 0) {
            events.push({ date: String(inst.paidDate).slice(0, 10), interest });
          }
        }
      }
    } else if (loan.status === 'Closed') {
      const hasLoanReceipts = receipts.some((r) => r.loanId === (loan.loanId || loan.id));
      if (!hasLoanReceipts) {
        const refDate = loan.closureDate || loan.disbursedDate;
        const interest = Number(loan.paidInterest ?? loan.interest ?? 0);
        if (refDate && interest > 0) {
          events.push({ date: String(refDate).slice(0, 10), interest });
        }
      }
    }
  }

  return events;
}

async function getAnnualCapitalProfitability({ financialYear, startDate, endDate } = {}) {
  const [capitalRecords, receipts, loans, history] = await Promise.all([
    CapitalRecord.find().sort({ date: -1, createdAt: -1 }).lean(),
    Receipt.find({}, 'receiptNo loanId collectedDate interestComponent').lean(),
    Loan.find({}, 'loanId principal interest totalPayable schedule status disbursedDate').lean(),
    FinancialReport.find({ reportType: 'ANNUAL_CAPITAL' }).sort({ periodKey: -1 }).lean(),
  ]);

  const interestEvents = extractInterestEvents({ receipts, loans });

  // Determine available financial years from loans, capital records, and interest events
  const fySet = new Set();
  capitalRecords.forEach((c) => { if (c.financialYear) fySet.add(c.financialYear); });
  loans.forEach((l) => {
    const fy = getFinancialYearFromDate(l.disbursedDate);
    if (fy) fySet.add(fy);
  });
  interestEvents.forEach((e) => {
    const fy = getFinancialYearFromDate(e.date);
    if (fy) fySet.add(fy);
  });
  const currentFy = getFinancialYearFromDate(new Date().toISOString().slice(0, 10));
  if (currentFy) fySet.add(currentFy);

  const availableFinancialYears = Array.from(fySet).sort((a, b) => b.localeCompare(a));

  const computeForBounds = (b) => {
    const manualCapital = capitalRecords
      .filter((c) => c.date <= b.endDate)
      .reduce((sum, c) => sum + (c.type === 'Withdrawal' ? -Number(c.amount || 0) : Number(c.amount || 0)), 0);

    // Automatically compute capital from disbursed loan principals if no manual capital records exist
    const disbursedCapital = loans
      .filter((l) => !l.disbursedDate || l.disbursedDate <= b.endDate)
      .reduce((sum, l) => sum + Number(l.principal || 0), 0);

    const safeTotalCapital = Math.max(0, manualCapital > 0 ? manualCapital : disbursedCapital);
    const interestRecovered12M = interestEvents
      .filter((e) => e.date >= b.startDate && e.date <= b.endDate)
      .reduce((sum, e) => sum + Number(e.interest || 0), 0);

    const annualInterestReturnPct = safeTotalCapital > 0
      ? Number(((interestRecovered12M / safeTotalCapital) * 100).toFixed(2))
      : 0;

    return { totalCapital: safeTotalCapital, interestRecovered12M, annualInterestReturnPct };
  };

  const yearlyRows = availableFinancialYears.map((fy) => {
    const b = getFinancialYearBounds(fy);
    const metrics = computeForBounds(b);
    return {
      financialYear: fy,
      startDate: b.startDate,
      endDate: b.endDate,
      ...metrics,
    };
  });

  const activeFy = financialYear && availableFinancialYears.includes(financialYear)
    ? financialYear
    : availableFinancialYears[0] || currentFy;

  const bounds = (startDate && endDate)
    ? { startDate, endDate }
    : getFinancialYearBounds(activeFy) || { startDate: `${new Date().getFullYear()}-04-01`, endDate: `${new Date().getFullYear() + 1}-03-31` };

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

function extractOverdueBadDebtLosses({ loans = [], badDebtRecords = [], clients = [] }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(todayStr).getTime();
  const msPerDay = 86400000;
  const clientNameMap = new Map(clients.map((c) => [c.clientId || c.id, c.name]));
  const seenLoanIds = new Set();
  const overdueLosses = [];

  for (const bd of badDebtRecords) {
    const lid = bd.loanId;
    if (seenLoanIds.has(lid)) continue;
    seenLoanIds.add(lid);
    overdueLosses.push({
      id: bd.badDebtId || bd.id,
      loanId: lid,
      clientName: clientNameMap.get(bd.clientId) || bd.clientId,
      recognizedDate: bd.recognizedDate,
      financialYear: bd.financialYear || getFinancialYearFromDate(bd.recognizedDate),
      daysOverdue: 0,
      overdueInstallments: 0,
      amount: Number(bd.amount || 0),
      reason: bd.reason || 'Recognized Bad Debt',
    });
  }

  for (const loan of loans) {
    const lid = loan.loanId || loan.id;
    if (seenLoanIds.has(lid) || loan.status === 'Closed') continue;

    let overdueAmount = 0;
    let overdueInstallments = 0;
    let maxDaysOverdue = 0;
    let earliestOverdueDate = '';

    if (Array.isArray(loan.schedule) && loan.schedule.length > 0) {
      for (const inst of loan.schedule) {
        if (inst.status === 'Paid') continue;
        if (inst.dueDate && inst.dueDate < todayStr) {
          const dueAmt = Number(inst.amountDue ?? inst.emi ?? loan.weeklyEmi ?? 0);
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
      }
    }

    if (overdueAmount > 0) {
      seenLoanIds.add(lid);
      overdueLosses.push({
        id: `OD-${lid}`,
        loanId: lid,
        clientName: loan.clientName || clientNameMap.get(loan.clientId) || loan.clientId,
        recognizedDate: earliestOverdueDate,
        financialYear: getFinancialYearFromDate(earliestOverdueDate),
        daysOverdue: maxDaysOverdue,
        overdueInstallments,
        amount: overdueAmount,
        reason: `${overdueInstallments} overdue EMI(s) · ${maxDaysOverdue}d overdue`,
      });
    }
  }

  return overdueLosses.sort((a, b) => String(b.recognizedDate).localeCompare(String(a.recognizedDate)));
}

async function getNetProfitReport({
  periodType = 'Monthly',
  financialYear,
  startDate,
  endDate,
} = {}) {
  const validPeriodType = ['Monthly', 'Quarterly', 'Yearly', 'FY'].includes(periodType) ? periodType : 'Monthly';

  const [receipts, loans, clients, expenditures, badDebtRecords, history] = await Promise.all([
    Receipt.find({}, 'receiptNo loanId collectedDate interestComponent').lean(),
    Loan.find({}, 'loanId clientId interest totalPayable weeklyEmi schedule status disbursedDate').lean(),
    Client.find({}, 'clientId name').lean(),
    Expenditure.find({}, 'date amount category description submittedBy').lean(),
    BadDebtRecord.find().sort({ recognizedDate: -1, createdAt: -1 }).lean(),
    FinancialReport.find({ reportType: 'NET_PROFIT' }).sort({ periodKey: -1 }).lean(),
  ]);

  const interestEvents = extractInterestEvents({ receipts, loans });
  const overdueLosses = extractOverdueBadDebtLosses({ loans, badDebtRecords, clients });

  const inRange = (d) => {
    if (!d) return false;
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    if (financialYear && financialYear !== 'ALL') {
      const bounds = getFinancialYearBounds(financialYear);
      if (bounds && (d < bounds.startDate || d > bounds.endDate)) return false;
    }
    return true;
  };

  const fySet = new Set();
  interestEvents.forEach((e) => { const fy = getFinancialYearFromDate(e.date); if (fy) fySet.add(fy); });
  expenditures.forEach((e) => { const fy = getFinancialYearFromDate(e.date); if (fy) fySet.add(fy); });
  overdueLosses.forEach((b) => { const fy = getFinancialYearFromDate(b.recognizedDate); if (fy) fySet.add(fy); });
  const availableFinancialYears = Array.from(fySet).sort((a, b) => b.localeCompare(a));

  const bucketMap = new Map();
  const ensureBucket = (dateStr) => {
    const key = getPeriodKeyFromDate(dateStr, validPeriodType);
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

  for (const ev of interestEvents) {
    if (!inRange(ev.date)) continue;
    const b = ensureBucket(ev.date);
    if (b) b.interestRecovered += Number(ev.interest || 0);
  }

  for (const exp of expenditures) {
    if (!inRange(exp.date)) continue;
    const b = ensureBucket(exp.date);
    if (b) b.totalCompanyExpenses += Number(exp.amount || 0);
  }

  const filteredBadDebtRecords = overdueLosses.filter((bd) => inRange(bd.recognizedDate));
  for (const bd of filteredBadDebtRecords) {
    const b = ensureBucket(bd.recognizedDate);
    if (b) b.badDebtLosses += Number(bd.amount || 0);
  }

  const rows = Array.from(bucketMap.values())
    .map((r) => ({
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
    financialYear: financialYear || 'ALL',
    startDate: startDate || '',
    endDate: endDate || '',
    availableFinancialYears,
    summary,
    rows,
    badDebtRecords: filteredBadDebtRecords,
    history,
  };
}

async function createCapitalRecord({ date, type, amount, source, notes, actor }) {
  const financialYear = getFinancialYearFromDate(date);
  if (!financialYear) throw new AppError('Invalid capital record date', 400);

  const capitalId = generateEntityId('CAP');
  const record = await CapitalRecord.create({
    capitalId,
    date,
    financialYear,
    type,
    amount: Number(amount),
    source: source || 'Owner Capital',
    notes: notes || '',
    recordedBy: actor?.name || 'Administrator',
  });

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'CAPITAL_RECORD_ADDED',
    entity: capitalId,
    details: `${type} ₹${amount} (${source || 'Owner Capital'}) on ${date}`,
  });

  return record;
}

async function deleteCapitalRecord({ capitalId, actor }) {
  const deleted = await CapitalRecord.findOneAndDelete({ capitalId });
  if (!deleted) throw new AppError('Capital record not found', 404);

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'CAPITAL_RECORD_DELETED',
    entity: capitalId,
    details: `Removed ${deleted.type} ₹${deleted.amount} (${deleted.date})`,
  });

  return deleted;
}

async function createBadDebtRecord({ loanId, recognizedDate, amount, reason, actor }) {
  const loan = await Loan.findOne({ loanId }).lean();
  if (!loan) throw new AppError(`Loan ${loanId} not found`, 404);

  const existing = await BadDebtRecord.findOne({ loanId }).lean();
  if (existing) {
    throw new AppError(`Bad debt already recognized for loan ${loanId} (${existing.badDebtId})`, 409);
  }

  const financialYear = getFinancialYearFromDate(recognizedDate);
  const badDebtId = generateEntityId('BD');

  const record = await BadDebtRecord.create({
    badDebtId,
    loanId,
    clientId: loan.clientId,
    recognizedDate,
    financialYear,
    amount: Number(amount),
    reason,
    recordedBy: actor?.name || 'Administrator',
  });

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'BAD_DEBT_RECOGNIZED',
    entity: badDebtId,
    details: `Loan ${loanId}: ₹${amount} written off on ${recognizedDate} (${reason})`,
  });

  return record;
}

async function deleteBadDebtRecord({ badDebtId, actor }) {
  const deleted = await BadDebtRecord.findOneAndDelete({ badDebtId });
  if (!deleted) throw new AppError('Bad debt record not found', 404);

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'BAD_DEBT_REMOVED',
    entity: badDebtId,
    details: `Reversed bad debt ₹${deleted.amount} for loan ${deleted.loanId}`,
  });

  return deleted;
}

async function saveFinancialReportSnapshot({ reportType, periodType, periodKey, startDate, endDate, notes, actor }) {
  let payload;
  if (reportType === 'ANNUAL_CAPITAL') {
    const cap = await getAnnualCapitalProfitability({
      financialYear: periodType === 'FY' ? periodKey : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    payload = {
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
    const np = await getNetProfitReport({
      periodType,
      financialYear: periodType === 'FY' ? periodKey : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
    const matchedRow = np.rows.find((r) => r.periodKey === periodKey);
    const metrics = matchedRow || {
      interestRecovered: np.summary.totalInterestRecovered,
      totalCompanyExpenses: np.summary.totalCompanyExpenses,
      badDebtLosses: np.summary.badDebtLosses,
      netProfit: np.summary.netProfit,
    };
    payload = {
      startDate: startDate || '',
      endDate: endDate || '',
      totalCapital: 0,
      interestRecovered: metrics.interestRecovered,
      annualInterestReturnPct: 0,
      totalCompanyExpenses: metrics.totalCompanyExpenses,
      badDebtLosses: metrics.badDebtLosses,
      netProfit: metrics.netProfit,
    };
  }

  const reportId = `REP-${reportType === 'ANNUAL_CAPITAL' ? 'CAP' : 'NP'}-${periodKey}`;
  const doc = await FinancialReport.findOneAndUpdate(
    { reportType, periodType, periodKey },
    {
      reportId,
      reportType,
      periodType,
      periodKey,
      ...payload,
      notes: notes || '',
      generatedBy: actor?.name || 'Administrator',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await AuditLog.create({
    user: actor?.name || 'Administrator',
    role: actor?.role || 'admin',
    action: 'FINANCIAL_REPORT_SAVED',
    entity: reportId,
    details: `Saved ${reportType} (${periodType}: ${periodKey})`,
  });

  return doc;
}

async function forecloseLoan({ loanId, mode = 'Cash', referenceId = '', remarks = '', idempotencyKey, actor }) {
  if (idempotencyKey) {
    const existingReceipt = await Receipt.findOne({ idempotencyKey }).lean();
    if (existingReceipt) {
      const existingForeclosure = await ForeclosureRecord.findOne({ loanId }).lean();
      return { receipt: existingReceipt, foreclosure: existingForeclosure, duplicate: true };
    }
  }

  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      const loan = await Loan.findOne({ loanId }).session(session);
      if (!loan) throw new AppError('Loan not found', 404);
      if (loan.status === 'Closed') throw new AppError('Loan is already closed', 400);

      if (actor.role === 'agent' && actor.profileId && loan.agentId !== actor.profileId) {
        throw new AppError('Agents can only force close their assigned loans', 403);
      }

      const unpaidSlots = loan.schedule.filter((s) => s.status !== 'Paid');
      const totalSettlementAmount = unpaidSlots.reduce(
        (sum, s) => sum + Math.max(0, Number(s.amountDue || 0) - Number(s.paidAmount || 0)),
        0
      );

      if (totalSettlementAmount <= 0) {
        throw new AppError('No remaining EMI balance to settle on this loan', 400);
      }

      const principalSettled = Math.max(0, Number(loan.principal || 0) - Number(loan.principalRecovered || 0));
      const interestSettled = Math.max(0, totalSettlementAmount - principalSettled);

      const today = new Date().toISOString().split('T')[0];
      const receiptNo = `RCP-FC-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;
      const foreclosureId = generateEntityId('FC');
      const closureCertificateNo =
        loan.closureCertificateNo ||
        (await allocateUniqueClosureCertificateNo(today.slice(0, 4), session));

      for (const slot of unpaidSlots) {
        slot.paidAmount = Number(slot.amountDue || 0);
        slot.status = 'Paid';
        slot.paidDate = today;
        slot.receiptNo = receiptNo;
      }

      loan.amountRecovered = Number(loan.amountRecovered || 0) + totalSettlementAmount;
      loan.principalRecovered = Number(loan.principalRecovered || 0) + principalSettled;
      loan.interestEarned = Number(loan.interestEarned || 0) + interestSettled;
      loan.status = 'Closed';
      loan.closureDate = today;
      loan.closureCertificateNo = closureCertificateNo;
      loan.settlementRemarks = remarks || 'Force closed - all remaining EMIs paid in full';
      await loan.save({ session });

      const [receipt] = await Receipt.create(
        [
          {
            receiptNo,
            idempotencyKey: idempotencyKey || undefined,
            loanId: loan.loanId,
            clientId: loan.clientId,
            agentId: actor.profileId || loan.agentId,
            sectorId: loan.sectorId,
            cycleId: loan.cycleId,
            weekNumber: loan.tenureWeeks,
            amount: totalSettlementAmount,
            principalComponent: principalSettled,
            interestComponent: interestSettled,
            mode,
            referenceId: referenceId || '',
            collectedDate: today,
          },
        ],
        { session }
      );

      const [foreclosure] = await ForeclosureRecord.create(
        [
          {
            foreclosureId,
            loanId: loan.loanId,
            clientId: loan.clientId,
            agentId: actor.profileId || loan.agentId,
            foreclosedDate: today,
            remainingWeeksSettled: unpaidSlots.length,
            principalSettled,
            interestSettled,
            totalSettlementAmount,
            mode,
            referenceId: referenceId || '',
            receiptNo,
            closureCertificateNo,
            remarks: loan.settlementRemarks,
            processedBy: actor?.name || 'Administrator',
          },
        ],
        { session }
      );

      await Agent.updateOne(
        { agentId: actor.profileId || loan.agentId },
        { $inc: { lifetimeCollections: totalSettlementAmount } },
        { session }
      );

      await AuditLog.create(
        [
          {
            user: actor?.name || 'Administrator',
            role: actor?.role || 'admin',
            action: 'LOAN_FORCE_CLOSED',
            entity: loan.loanId,
            details: `Force closed ${unpaidSlots.length} remaining week(s) for ₹${totalSettlementAmount} via ${mode} (${receiptNo})`,
          },
        ],
        { session }
      );

      result = { loan, receipt, foreclosure, duplicate: false };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

module.exports = {
  generateEntityId,
  allocateUniqueClosureCertificateNo,
  generateSchedule,
  allocateCollectionPayment,
  recordCollection,
  forecloseLoan,
  approveLoanRequest,
  getCompanyPortfolioReport,
  getCompanyBalanceSheet,
  upsertBalanceLog,
  getAnnualCapitalProfitability,
  getNetProfitReport,
  createCapitalRecord,
  deleteCapitalRecord,
  createBadDebtRecord,
  deleteBadDebtRecord,
  saveFinancialReportSnapshot,
};
