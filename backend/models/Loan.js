const mongoose = require('mongoose');

const installmentSchema = new mongoose.Schema(
  {
    weekNumber: { type: Number, required: true },
    dueDate: { type: String, required: true }, // YYYY-MM-DD
    amountDue: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Upcoming', 'Due', 'Overdue', 'Partial', 'Paid'],
      default: 'Upcoming',
    },
    paidAmount: { type: Number, default: 0 },
    paidDate: { type: String, default: null },
    receiptNo: { type: String, default: null },
    nonPaymentReason: { type: String, default: null },
    missedReason: { type: String, default: null },
    followUpDate: { type: String, default: null },
    nonPaymentHistory: { type: Array, default: [] },
  },
  { _id: false }
);

const loanSchema = new mongoose.Schema(
  {
    loanId: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    agentId: { type: String, required: true, index: true },
    sectorId: { type: String, required: true, index: true },
    cycleId: { type: String, required: true, index: true },
    principal: { type: Number, required: true },
    interest: { type: Number, required: true },
    totalPayable: { type: Number, required: true },
    tenureWeeks: { type: Number, required: true },
    weeklyEmi: { type: Number, required: true },
    disbursedDate: { type: String, required: true },
    disbursementMode: { type: String, default: 'Direct Bank Transfer' },
    disbursementRef: { type: String, default: '' },
    amountRecovered: { type: Number, default: 0 },
    principalRecovered: { type: Number, default: 0 },
    interestEarned: { type: Number, default: 0 },
    status: { type: String, enum: ['Active', 'Closed'], default: 'Active', index: true },
    closureDate: { type: String, default: null },
    settlementRemarks: { type: String, default: '' },
    closureCertificateNo: { type: String, unique: true, sparse: true },
    schedule: [installmentSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Loan', loanSchema);
