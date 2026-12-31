const express = require('express');
const { Agent, Sector, LoanCycle, AuditLog, BalanceLog } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { addCycleSchema, addAgentSchema, addSectorSchema, balanceLogSchema } = require('../validators/schemas');
const {
  getCompanyPortfolioReport,
  getCompanyBalanceSheet,
  upsertBalanceLog,
} = require('../services/financeService');

const router = express.Router();
router.use(requireAuth);

// Readable by authenticated agents/admin for dropdowns & directory views
router.get(
  '/cycles',
  asyncHandler(async (req, res) => {
    const cycles = await LoanCycle.find({ active: true }).sort({ cycleId: 1 }).lean();
    res.json({ cycles });
  })
);

router.get(
  '/sectors',
  asyncHandler(async (req, res) => {
    const sectors = await Sector.find().sort({ sectorId: 1 }).lean();
    res.json({ sectors });
  })
);

// Agents can also create a new centre (matches existing Agent Portal feature)
router.post(
  '/sectors',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const payload = addSectorSchema.parse(req.body);
    const count = await Sector.countDocuments();
    const sectorId = `SEC-${String(count + 1).padStart(2, '0')}`;

    const sector = await Sector.create({ sectorId, ...payload });
    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'SECTOR_CREATED',
      entity: sectorId,
      details: `${payload.name} (${payload.locality})`,
    });

    res.status(201).json({ sector });
  })
);

// Admin-only management routes
router.post(
  '/cycles',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = addCycleSchema.parse(req.body);
    const count = await LoanCycle.countDocuments();
    const cycleId = `CYC-${String(count + 1).padStart(2, '0')}`;

    const cycle = await LoanCycle.create({ cycleId, ...payload });
    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'CYCLE_CREATED',
      entity: cycleId,
      details: `${payload.name}: ₹${payload.principal} / ${payload.tenureWeeks}w`,
    });

    res.status(201).json({ cycle });
  })
);

router.get(
  '/agents',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const agents = await Agent.find().sort({ agentId: 1 }).lean();
    res.json({ agents });
  })
);

router.post(
  '/agents',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = addAgentSchema.parse(req.body);
    const count = await Agent.countDocuments();
    const agentId = `AGT-${String(count + 1).padStart(2, '0')}`;

    const agent = await Agent.create({ agentId, ...payload });
    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'AGENT_CREATED',
      entity: agentId,
      details: payload.name,
    });

    res.status(201).json({ agent });
  })
);

router.patch(
  '/agents/:agentId/status',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const agent = await Agent.findOne({ agentId: req.params.agentId });
    if (!agent) throw new AppError('Agent not found', 404);

    agent.status = agent.status === 'Active' ? 'Inactive' : 'Active';
    agent.statusNote = req.body.reason || '';
    await agent.save();

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'AGENT_STATUS_UPDATED',
      entity: agent.agentId,
      details: `${agent.status}${agent.statusNote ? `: ${agent.statusNote}` : ''}`,
    });

    res.json({ agent });
  })
);

router.get(
  '/reports/portfolio',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const portfolio = await getCompanyPortfolioReport();
    res.json({ portfolio });
  })
);

router.get(
  '/reports/balance-sheet',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const report = await getCompanyBalanceSheet({ year: req.query.year });
    res.json(report);
  })
);

router.get(
  '/balance-log',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const balanceLogs = await BalanceLog.find().sort({ month: -1 }).lean();
    res.json({ balanceLogs });
  })
);

router.post(
  '/balance-log',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = balanceLogSchema.parse(req.body);
    const balanceLog = await upsertBalanceLog({
      month: payload.month,
      notes: payload.notes,
      actor: req.user,
    });
    res.status(201).json({ balanceLog });
  })
);

router.delete(
  '/balance-log/:month',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const deleted = await BalanceLog.findOneAndDelete({
      $or: [{ month: req.params.month }, { balanceLogId: req.params.month }],
    });
    if (!deleted) throw new AppError('Balance log entry not found', 404);

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'BALANCE_LOG_DELETED',
      entity: deleted.balanceLogId,
      details: `Removed balance log for ${deleted.month}`,
    });

    res.json({ deleted: true, month: deleted.month });
  })
);

router.get(
  '/audit',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ logs });
  })
);

module.exports = router;
