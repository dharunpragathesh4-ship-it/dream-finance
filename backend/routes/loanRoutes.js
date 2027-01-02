const express = require('express');
const { Loan, LoanRequest, Receipt, AuditLog, ForeclosureRecord } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const {
  collectEmiSchema,
  forecloseLoanSchema,
  nonPaymentSchema,
  submitLoanRequestSchema,
  approveRequestSchema,
  rejectRequestSchema,
} = require('../validators/schemas');
const { generateEntityId, recordCollection, forecloseLoan, approveLoanRequest } = require('../services/financeService');

const router = express.Router();
router.use(requireAuth);

// Scoped loan list: client sees own, agent sees assigned, admin sees all
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === 'client') filter.clientId = req.user.profileId;
    if (req.user.role === 'agent') filter.agentId = req.user.profileId;

    const loans = await Loan.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ loans });
  })
);

router.get(
  '/:loanId/receipts',
  asyncHandler(async (req, res) => {
    const loan = await Loan.findOne({ loanId: req.params.loanId }).lean();
    if (!loan) throw new AppError('Loan not found', 404);

    if (req.user.role === 'client' && loan.clientId !== req.user.profileId) {
      throw new AppError('Forbidden', 403);
    }
    if (req.user.role === 'agent' && loan.agentId !== req.user.profileId) {
      throw new AppError('Forbidden', 403);
    }

    const receipts = await Receipt.find({ loanId: loan.loanId }).sort({ weekNumber: 1 }).lean();
    res.json({ receipts });
  })
);

// Agent submits a new loan application
router.post(
  '/requests',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const payload = submitLoanRequestSchema.parse(req.body);
    const requestId = generateEntityId('REQ');

    const created = await LoanRequest.create({
      requestId,
      agentId: req.user.profileId || 'AGT-01',
      ...payload,
    });

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'LOAN_REQUEST_SUBMITTED',
      entity: requestId,
      details: `Submitted application for ${payload.clientData.name}`,
    });

    res.status(201).json({ request: created });
  })
);

router.get(
  '/requests',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'agent' ? { agentId: req.user.profileId } : {};
    const requests = await LoanRequest.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ requests });
  })
);

// Admin accepts request and sets disbursement mode -> sends to Agent
router.post(
  '/requests/:requestId/accept',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const reqDoc = await LoanRequest.findOne({ requestId: req.params.requestId });
    if (!reqDoc) throw new AppError('Loan request not found', 404);
    if (!['Pending', 'Pending Approval'].includes(reqDoc.status)) {
      throw new AppError(`Cannot accept request in "${reqDoc.status}" state`, 409);
    }
    reqDoc.status = 'Awaiting Agent Disbursement';
    reqDoc.disbursementMode = req.body.disbursementMode || 'Direct Bank Transfer (NEFT)';
    reqDoc.acceptedDate = new Date().toISOString().slice(0, 10);
    await reqDoc.save();

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'LOAN_REQUEST_ACCEPTED',
      entity: reqDoc.requestId,
      details: `Accepted for ${reqDoc.clientData?.name} via ${reqDoc.disbursementMode}`,
    });
    res.json({ request: reqDoc });
  })
);

// Agent confirms disbursement date & sends verification to Admin
router.post(
  '/requests/:requestId/agent-disburse',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const reqDoc = await LoanRequest.findOne({ requestId: req.params.requestId });
    if (!reqDoc) throw new AppError('Loan request not found', 404);
    if (req.user.role === 'agent' && reqDoc.agentId !== req.user.profileId) {
      throw new AppError('Forbidden: you can only disburse your own assigned loan requests', 403);
    }
    if (reqDoc.status !== 'Awaiting Agent Disbursement') {
      throw new AppError(`Cannot confirm disbursement for request in "${reqDoc.status}" state`, 409);
    }
    const disbursedDate = req.body.disbursedDate || new Date().toISOString().slice(0, 10);
    const note = req.body.note || '';
    reqDoc.status = 'Pending Admin Verification';
    reqDoc.agentDisbursedDate = disbursedDate;
    reqDoc.disbursementNote = note;
    reqDoc.disbursementVerificationMessage = `Disbursed on ${disbursedDate} via ${reqDoc.disbursementMode}${note ? ` (${note})` : ''}`;
    await reqDoc.save();

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'AGENT_DISBURSEMENT_SUBMITTED',
      entity: reqDoc.requestId,
      details: reqDoc.disbursementVerificationMessage,
    });
    res.json({ request: reqDoc });
  })
);

// Admin sanctions or rejects loan request
router.post(
  '/requests/:requestId/approve',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { disbursementMode, disbursementRef } = approveRequestSchema.parse(req.body);
    const result = await approveLoanRequest({
      requestId: req.params.requestId,
      disbursementMode,
      disbursementRef,
      actor: req.user,
    });
    res.json(result);
  })
);

router.post(
  '/requests/:requestId/reject',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { reason } = rejectRequestSchema.parse(req.body);
    const request = await LoanRequest.findOne({ requestId: req.params.requestId });
    if (!request) throw new AppError('Loan request not found', 404);
    if (!['Pending', 'Pending Approval', 'Awaiting Agent Disbursement', 'Pending Admin Verification'].includes(request.status)) {
      throw new AppError(`Loan request already ${request.status}`, 409);
    }

    request.status = 'Rejected';
    request.rejectionReason = reason;
    await request.save();

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'LOAN_REQUEST_REJECTED',
      entity: request.requestId,
      details: reason,
    });

    res.json({ request });
  })
);

// Agent or Admin records EMI collection (idempotent + transactional)
router.post(
  '/collect',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const payload = collectEmiSchema.parse(req.body);
    const result = await recordCollection({ ...payload, actor: req.user });
    res.status(result.duplicate ? 200 : 201).json(result);
  })
);

// Agent or Admin force-closes an active loan by settling all remaining EMIs instantly
router.post(
  '/foreclose',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const payload = forecloseLoanSchema.parse(req.body);
    const result = await forecloseLoan({ ...payload, actor: req.user });
    res.status(result.duplicate ? 200 : 201).json(result);
  })
);

// List foreclosure records
router.get(
  '/foreclosures',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'agent' && req.user.profileId ? { agentId: req.user.profileId } : {};
    const foreclosures = await ForeclosureRecord.find(filter).sort({ foreclosedDate: -1, createdAt: -1 }).lean();
    res.json({ foreclosures });
  })
);

// Agent records missed installment reason
router.post(
  '/non-payment',
  requireRole('agent', 'admin'),
  asyncHandler(async (req, res) => {
    const { loanId, weekNumber, reason, followUpDate, remarks } = nonPaymentSchema.parse(req.body);
    const loan = await Loan.findOne({ loanId });
    if (!loan) throw new AppError('Loan not found', 404);

    if (req.user.role === 'agent' && loan.agentId !== req.user.profileId) {
      throw new AppError('Forbidden', 403);
    }

    const slot = loan.schedule.find((s) => s.weekNumber === weekNumber);
    if (!slot) throw new AppError('Installment week not found', 404);
    if (slot.status === 'Paid') throw new AppError('Installment already paid', 409);

    slot.status = 'Overdue';
    slot.nonPaymentReason = reason;
    slot.followUpDate = followUpDate;
    if (!Array.isArray(slot.nonPaymentHistory)) slot.nonPaymentHistory = [];
    slot.nonPaymentHistory.push({
      reason,
      followUpDate,
      remarks: remarks || '',
      recordedBy: req.user.name,
      recordedAt: new Date().toISOString(),
    });
    await loan.save();

    await AuditLog.create({
      user: req.user.name,
      role: req.user.role,
      action: 'NON_PAYMENT_LOGGED',
      entity: loanId,
      details: `Week ${weekNumber}: ${reason} (follow-up ${followUpDate}) ${remarks}`.trim(),
    });

    res.json({ loan });
  })
);

module.exports = router;
