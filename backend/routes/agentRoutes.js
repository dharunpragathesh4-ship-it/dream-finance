const express = require('express');
const { FollowUpLog, AgentQuery, Receipt } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { followUpSchema, agentQuerySchema } = require('../validators/schemas');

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
      logId: `FUL-${Date.now().toString().slice(-6)}`,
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
      queryId: `QRY-${Date.now().toString().slice(-6)}`,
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

    if (req.body.agentResponse !== undefined) query.agentResponse = req.body.agentResponse;
    if (req.body.actionPlan !== undefined) query.actionPlan = req.body.actionPlan;
    if (req.user.role === 'admin' && req.body.adminRemark !== undefined) {
      query.adminRemark = req.body.adminRemark;
    }
    if (req.body.status) query.status = req.body.status;

    await query.save();
    res.json({ query });
  })
);

module.exports = router;
