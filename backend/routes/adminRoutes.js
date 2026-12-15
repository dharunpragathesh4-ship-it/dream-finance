const express = require('express');
const { Agent, Sector, LoanCycle, AuditLog } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { addCycleSchema, addAgentSchema, addSectorSchema } = require('../validators/schemas');
const { getCompanyPortfolioReport } = require('../services/financeService');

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
  '/audit',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ logs });
  })
);

module.exports = router;
