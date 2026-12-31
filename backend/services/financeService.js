const mongoose = require('mongoose');
const { randomUUID: uuidv4 } = require('crypto');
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
      const interestRatio = loan.totalPayable > 0 ? loan.interest / loan.totalPayable : 0;
      const interestComponent = Math.round(amount * interestRatio);
      const principalComponent = amount - interestComponent;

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

      const clientId = `CL-${Date.now().toString().slice(-6)}`;
      const loanId = `LN-${Date.now().toString().slice(-6)}`;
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

module.exports = {
  generateSchedule,
  recordCollection,
  approveLoanRequest,
  getCompanyPortfolioReport,
  getCompanyBalanceSheet,
  upsertBalanceLog,
};
