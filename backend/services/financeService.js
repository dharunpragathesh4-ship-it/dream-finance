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

module.exports = {
  generateSchedule,
  recordCollection,
  approveLoanRequest,
  getCompanyPortfolioReport,
};
