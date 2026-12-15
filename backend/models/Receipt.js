const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    loanId: { type: String, required: true, index: true },
    clientId: { type: String, required: true, index: true },
    agentId: { type: String, required: true, index: true },
    sectorId: { type: String, required: true, index: true },
    cycleId: { type: String, required: true },
    weekNumber: { type: Number, required: true },
    amount: { type: Number, required: true },
    principalComponent: { type: Number, required: true },
    interestComponent: { type: Number, required: true },
    mode: { type: String, enum: ['Cash', 'UPI', 'Bank Transfer'], required: true },
    denominations: { type: Map, of: Number, default: {} },
    referenceId: { type: String, default: '' },
    collectedDate: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Receipt', receiptSchema);
