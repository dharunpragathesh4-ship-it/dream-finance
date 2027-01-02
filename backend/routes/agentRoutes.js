const express = require('express');
const { FollowUpLog, AgentQuery, Receipt, Expenditure, AuditLog } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { followUpSchema, agentQuerySchema, expenditureSchema } = require('../validators/schemas');
const { generateEntityId } = require('../services/financeService');

const router = express.Router();
router.use(requireAuth, requireRole('agent', 'admin'));

router.get(
  '/reconciliation',
  asyncHandler(async (req, res) => {
    const agentId = req.user.role === 'agent' ? req.user.profileId : req.query.agentId;
    const today = new Date().toISOString().split('T')[0];

    const match = { collectedDate: today };
    if (agentId) match.agentId = agentId;

    const receipts = await Receipt.find(match).lean();
    const summary = receipts.reduce(
      (acc, r) => {
        acc.totalCollected += r.amount;
        if (r.mode === 'Cash') acc.cashTotal += r.amount;
        else acc.digitalTotal += r.amount;
        acc.count += 1;
        return acc;
      },
      { date: today, totalCollected: 0, cashTotal: 0, digitalTotal: 0, count: 0 }
    );

    res.json({ reconciliation: summary, receipts });
  })
);

router.post(
  '/followups',
  asyncHandler(async (req, res) => {
    const payload = followUpSchema.parse(req.body);
    const log = await FollowUpLog.create({
      logId: generateEntityId('FUL'),
      agentId: req.user.profileId || 'AGT-01',
      ...payload,
    });
    res.status(201).json({ log });
  })
);

router.get(
  '/queries',
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'agent' ? { agentId: req.user.profileId } : {};
    const queries = await AgentQuery.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ queries });
  })
);

router.post(
  '/queries',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = agentQuerySchema.parse(req.body);
    const query = await AgentQuery.create({
      queryId: generateEntityId('QRY'),
      ...payload,
    });
    res.status(201).json({ query });
  })
);

router.patch(
  '/queries/:queryId',
  asyncHandler(async (req, res) => {
    const query = await AgentQuery.findOne({ queryId: req.params.queryId });
    if (!query) throw new AppError('Query not found', 404);

    if (req.user.role === 'agent' && query.agentId !== req.user.profileId) {
      throw new AppError('Forbidden: you can only update your own queries', 403);
    }

    if (req.body.status !== undefined) {
      const allowedStatuses = ['Open', 'Responded', 'Resolved'];
      if (!allowedStatuses.includes(req.body.status)) {
        throw new AppError('Invalid query status', 400);
      }
      if (req.user.role === 'agent' && req.body.status === 'Resolved') {
        throw new AppError('Forbidden: only administrators can mark a query Resolved', 403);
      }
      query.status = req.body.status;
    }

    if (req.body.agentResponse !== undefined) query.agentResponse = req.body.agentResponse;
    if (req.body.actionPlan !== undefined) query.actionPlan = req.body.actionPlan;
    if (req.user.role === 'admin' && req.body.adminRemark !== undefined) {
      query.adminRemark = req.body.adminRemark;
    }

    await query.save();
    res.json({ query });
  })
);

router.get(
  '/expenses',
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'agent' ? { agentId: req.user.profileId } : {};
    const expenses = await Expenditure.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    res.json({ expenses });
  })
);

router.post(
  '/expenses',
  asyncHandler(async (req, res) => {
    const payload = expenditureSchema.parse(req.body);
    const expenseId = generateEntityId('EXP');
    const agentId = req.user.role === 'agent' ? (req.user.profileId || 'AGT-01') : 'ADMIN';
    const submittedBy = req.user.name || 'Administrator';

    const expense = await Expenditure.create({
      expenseId,
      ...payload,
      agentId,
      submittedBy,
    });

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'EXPENDITURE_RECORDED',
      entity: expenseId,
      details: `${payload.category}: ₹${payload.amount} (${payload.description})`,
    });

    res.status(201).json({ expense });
  })
);

router.delete(
  '/expenses/:expenseId',
  asyncHandler(async (req, res) => {
    const exp = await Expenditure.findOne({ expenseId: req.params.expenseId });
    if (!exp) throw new AppError('Expense not found', 404);
    if (req.user.role === 'agent' && exp.agentId !== req.user.profileId) {
      throw new AppError('Forbidden', 403);
    }
    await Expenditure.deleteOne({ expenseId: req.params.expenseId });
    res.json({ deleted: true });
  })
);

module.exports = router;
