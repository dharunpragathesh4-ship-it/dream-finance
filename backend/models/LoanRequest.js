const mongoose = require('mongoose');

const loanRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true, index: true },
    agentId: { type: String, required: true, index: true },
    sectorId: { type: String, required: true, index: true },
    cycleId: { type: String, required: true },
    principal: { type: Number, default: null },
    clientData: {
      name: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true },
      address: { type: String, default: '' },
      occupation: { type: String, default: '' },
    },
    checklist: {
      aadhaarVerified: { type: Boolean, default: false },
      rationCardVerified: { type: Boolean, default: false },
      bankPassbookVerified: { type: Boolean, default: false },
    },
    kyc: {
      aadhaarLast4: { type: String, default: '' },
      bankAccountLast4: { type: String, default: '' },
    },
    visit: {
      fieldNote: { type: String, default: '' },
      visitedAt: { type: Date, default: Date.now },
    },
    status: {
      type: String,
      enum: ['Pending', 'Pending Approval', 'Awaiting Agent Disbursement', 'Pending Admin Verification', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    disbursementMode: { type: String, default: '' },
    disbursementRef: { type: String, default: '' },
    acceptedDate: { type: String, default: '' },
    agentDisbursedDate: { type: String, default: '' },
    disbursementNote: { type: String, default: '' },
    disbursementVerificationMessage: { type: String, default: '' },
    sanctionedLoanId: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LoanRequest', loanRequestSchema);
