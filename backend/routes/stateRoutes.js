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
} = require('../models');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Retrieves all frontend collections from MongoDB scoped by role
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
      settings,
      sectors,
      loanCycles,
      agents,
      clients,
      loans,
      pendingLoanRequests,
      receipts,
      nonPayments,
      followUpLogs,
      reassignmentHistory,
      agentQueryLog,
      auditLog,
    ] = await Promise.all([
      AppSetting.findOne({ key: 'default' }).lean(),
      Sector.find().sort({ sectorId: 1 }).lean(),
      LoanCycle.find({ active: true }).sort({ cycleId: 1 }).lean(),
      isClient ? Promise.resolve([]) : Agent.find().sort({ agentId: 1 }).lean(),
      isClient ? Client.find({ clientId: req.user.profileId }).lean() : Client.find().lean(),
      Loan.find(loanFilter).sort({ createdAt: -1 }).lean(),
      isClient
        ? Promise.resolve([])
        : LoanRequest.find(isAgent ? { agentId: req.user.profileId } : {}).sort({ createdAt: -1 }).lean(),
      Receipt.find(receiptFilter).sort({ collectedDate: -1 }).lean(),
      isClient ? Promise.resolve([]) : NonPayment.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      isClient ? Promise.resolve([]) : FollowUpLog.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      req.user.role === 'admin' ? ReassignmentHistory.find().lean() : Promise.resolve([]),
      isClient ? Promise.resolve([]) : AgentQuery.find(isAgent ? { agentId: req.user.profileId } : {}).lean(),
      req.user.role === 'admin' ? AuditLog.find().sort({ createdAt: -1 }).limit(100).lean() : Promise.resolve([]),
    ]);

    res.json({
      settings,
      sectors,
      loanCycles,
      agents,
      clients,
      loans,
      pendingLoanRequests,
      receipts,
      nonPayments,
      followUpLogs,
      reassignmentHistory,
      agentQueryLog,
      auditLog,
    });
  })
);

module.exports = router;
