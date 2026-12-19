// Initialize all MongoDB collections and seed starter data from src/data/mockData.js
// Run: node backend/seed.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const { initCollections } = require('./initDb');
const {
  User,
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
} = require('./models');

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Set MONGO_URI in .env before running db:seed.');
    process.exit(1);
  }

  await initCollections();

  const mockSource = fs
    .readFileSync(path.join(__dirname, '..', 'src', 'data', 'mockData.js'), 'utf8')
    .replace(/\bexport\s+const\s+INITIAL_DATA\b/, 'var INITIAL_DATA');
  const sandbox = {};
  vm.runInNewContext(mockSource, sandbox);
  const { INITIAL_DATA } = sandbox;

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const agentPasswordHash = await bcrypt.hash('agent123', 10);
  const clientPasswordHash = await bcrypt.hash('client123', 10);

  // 1. Settings
  await AppSetting.updateOne(
    { key: 'default' },
    { $setOnInsert: { key: 'default', ...INITIAL_DATA.settings } },
    { upsert: true }
  );

  // 2. Sectors
  for (const s of INITIAL_DATA.sectors || []) {
    await Sector.updateOne(
      { sectorId: s.id },
      {
        $setOnInsert: {
          sectorId: s.id,
          name: s.name,
          locality: s.locality,
          collectionDays: s.collectionDays || [],
          defaultAgentId: s.defaultAgentId,
        },
      },
      { upsert: true }
    );
  }

  // 3. Loan Cycles
  for (const c of INITIAL_DATA.loanCycles || []) {
    await LoanCycle.updateOne(
      { cycleId: c.id },
      {
        $setOnInsert: {
          cycleId: c.id,
          name: c.name,
          principal: c.principal,
          interest: c.interest,
          tenureWeeks: c.tenureWeeks,
          weeklyEmi: c.weeklyEmi,
          description: c.description || '',
          active: true,
        },
      },
      { upsert: true }
    );
  }

  // 4. Agents + Agent User Accounts
  for (const a of INITIAL_DATA.agents || []) {
    await Agent.updateOne(
      { agentId: a.id },
      {
        $setOnInsert: {
          agentId: a.id,
          name: a.name,
          mobile: a.mobile,
          email: a.email || '',
          assignedSectors: a.assignedSectors || [],
          status: a.status || 'Active',
          statusNote: a.deactivatedReason || '',
          lifetimeCollections: a.totalCollections || 0,
        },
      },
      { upsert: true }
    );

    const username = a.id.toLowerCase();
    await User.updateOne(
      { username },
      {
        $setOnInsert: {
          username,
          passwordHash: agentPasswordHash,
          role: 'agent',
          profileId: a.id,
          name: a.name,
        },
      },
      { upsert: true }
    );
  }

  // 5. Admin User Account
  await User.updateOne(
    { username: 'admin' },
    {
      $setOnInsert: {
        username: 'admin',
        passwordHash: adminPasswordHash,
        role: 'admin',
        name: 'Dream Finance Admin',
      },
    },
    { upsert: true }
  );

  // 6. Clients + Client User Accounts
  for (const cl of INITIAL_DATA.clients || []) {
    await Client.updateOne(
      { clientId: cl.id },
      {
        $setOnInsert: {
          clientId: cl.id,
          name: cl.name,
          mobile: cl.mobile,
          sectorId: cl.sectorId,
          address: cl.address || '',
          occupation: cl.occupation || '',
          referredByAgentId: cl.referredByAgentId || 'AGT-01',
          kycVerified: true,
        },
      },
      { upsert: true }
    );

    const username = cl.id.toLowerCase();
    await User.updateOne(
      { username },
      {
        $setOnInsert: {
          username,
          passwordHash: clientPasswordHash,
          role: 'client',
          profileId: cl.id,
          name: cl.name,
        },
      },
      { upsert: true }
    );
  }

  // 7. Loans
  for (const l of INITIAL_DATA.loans || []) {
    const mappedSchedule = (l.schedule || []).map((s) => ({
      weekNumber: s.week,
      dueDate: s.dueDate,
      amountDue: s.amount || l.weeklyEmi,
      status:
        s.status === 'Paid'
          ? 'Paid'
          : s.status === 'Missed'
            ? 'Overdue'
            : s.status === 'Due Today'
              ? 'Due'
              : 'Upcoming',
      paidDate: s.paidDate || null,
      receiptNo: s.receiptNo || null,
    }));

    await Loan.updateOne(
      { loanId: l.id },
      {
        $setOnInsert: {
          loanId: l.id,
          clientId: l.clientId,
          agentId: l.agentId,
          sectorId: l.sectorId,
          cycleId: l.cycleId,
          principal: l.principal,
          interest: l.interest,
          totalPayable: l.principal + l.interest,
          tenureWeeks: l.tenureWeeks,
          weeklyEmi: l.weeklyEmi,
          disbursedDate: l.disbursedDate || '2026-08-01',
          amountRecovered: l.totalPaidAmount || 0,
          principalRecovered: l.paidPrincipal || 0,
          interestEarned: l.paidInterest || 0,
          status: l.status || 'Active',
          closureCertificateNo: l.closureCertificateNo || undefined,
          schedule: mappedSchedule,
        },
      },
      { upsert: true }
    );
  }

  // 8. Loan Requests
  for (const reqItem of INITIAL_DATA.pendingLoanRequests || []) {
    const statusMap = {
      'Pending Approval': 'Pending',
      Approved: 'Approved',
      Rejected: 'Rejected',
    };
    await LoanRequest.updateOne(
      { requestId: reqItem.id },
      {
        $setOnInsert: {
          requestId: reqItem.id,
          agentId: reqItem.agentId || 'AGT-01',
          sectorId: reqItem.sectorId || 'SEC-01',
          cycleId: reqItem.cycleId || 'CYCLE-A',
          clientData: {
            name: reqItem.clientName,
            mobile: reqItem.mobile || '9842000000',
            address: reqItem.address || '',
            occupation: reqItem.occupation || '',
          },
          visit: {
            fieldNote: reqItem.inPersonVisit?.agentRecommendation || '',
          },
          status: statusMap[reqItem.status] || 'Pending',
        },
      },
      { upsert: true }
    );
  }

  // 9. Receipts
  for (const r of INITIAL_DATA.receipts || []) {
    await Receipt.updateOne(
      { receiptNo: r.receiptNumber },
      {
        $setOnInsert: {
          receiptNo: r.receiptNumber,
          loanId: r.loanId,
          clientId: r.clientId,
          agentId: r.agentId,
          sectorId: r.sectorId || 'SEC-01',
          cycleId: r.cycleId || 'CYCLE-A',
          weekNumber: r.weekNumber || 1,
          amount: r.amountPaid || r.amount || 0,
          principalComponent: r.principalPaid || 0,
          interestComponent: r.interestPaid || 0,
          mode: r.paymentMode === 'UPI' ? 'UPI' : r.paymentMode === 'Bank Transfer' ? 'Bank Transfer' : 'Cash',
          denominations: r.denominations || {},
          referenceId: r.referenceId || '',
          collectedDate: r.date || '2026-11-24',
        },
      },
      { upsert: true }
    );
  }

  // 10. Non-Payments, Follow-Up Logs, Reassignments, Agent Queries, Audit Logs
  for (const np of INITIAL_DATA.nonPayments || []) {
    await NonPayment.updateOne(
      { nonPaymentId: np.id },
      {
        $setOnInsert: {
          nonPaymentId: np.id,
          loanId: np.loanId,
          clientId: np.clientId || 'UNKNOWN',
          agentId: np.agentId || 'AGT-01',
          weekNumber: np.weekNumber || 1,
          reason: np.reason || 'Recorded non-payment',
          followUpDate: np.followUpDate || '2026-11-27',
          remarks: np.remarks || '',
        },
      },
      { upsert: true }
    );
  }

  for (const fu of INITIAL_DATA.followUpLogs || []) {
    await FollowUpLog.updateOne(
      { logId: fu.id },
      {
        $setOnInsert: {
          logId: fu.id,
          agentId: fu.agentId,
          clientId: fu.clientId,
          loanId: fu.loanId,
          type: fu.type,
          outcome: fu.outcome,
          reasonCode: fu.reasonCode || '',
        },
      },
      { upsert: true }
    );
  }

  for (const rh of INITIAL_DATA.reassignmentHistory || []) {
    await ReassignmentHistory.updateOne(
      { reassignmentId: rh.id },
      {
        $setOnInsert: {
          reassignmentId: rh.id,
          fromAgentId: rh.fromAgentId,
          toAgentId: rh.toAgentId,
          sectorId: rh.sectorId || 'SEC-01',
          reason: rh.reason || '',
          reassignedBy: rh.reassignedBy || 'Admin',
          reassignedDate: rh.date || '2026-11-01',
        },
      },
      { upsert: true }
    );
  }

  for (const q of INITIAL_DATA.agentQueryLog || []) {
    await AgentQuery.updateOne(
      { queryId: q.id },
      {
        $setOnInsert: {
          queryId: q.id,
          agentId: q.agentId,
          clientId: q.clientId,
          loanId: q.loanId,
          borrowerName: q.borrowerName,
          issue: q.issue,
          deadlineDays: q.deadlineDays || 3,
          agentResponse: q.agentResponse || '',
          actionPlan: q.actionPlan || '',
          adminRemark: q.adminRemark || '',
          status: q.status === 'Resolved' ? 'Resolved' : q.agentResponse ? 'Responded' : 'Open',
        },
      },
      { upsert: true }
    );
  }

  const existingAuditCount = await AuditLog.countDocuments();
  if (existingAuditCount === 0 && Array.isArray(INITIAL_DATA.auditLog)) {
    await AuditLog.insertMany(
      INITIAL_DATA.auditLog.map((a) => ({
        user: a.user || 'System',
        role: a.role || 'admin',
        action: a.action || 'INIT',
        entity: a.entity || 'SYSTEM',
        details: a.details || '',
      }))
    );
  }

  console.log('[Seed] All 14 MongoDB collections initialized and seeded.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
