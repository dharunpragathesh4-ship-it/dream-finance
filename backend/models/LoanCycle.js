const mongoose = require('mongoose');

const loanCycleSchema = new mongoose.Schema(
  {
    cycleId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    principal: { type: Number, required: true, min: 1 },
    interest: { type: Number, required: true, min: 0 },
    tenureWeeks: { type: Number, required: true, min: 1 },
    weeklyEmi: { type: Number, required: true, min: 1 },
    description: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LoanCycle', loanCycleSchema);
