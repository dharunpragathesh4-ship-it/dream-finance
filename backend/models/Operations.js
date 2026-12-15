const mongoose = require('mongoose');

const followUpLogSchema = new mongoose.Schema(
  {
    logId: { type: String, required: true, unique: true },
    agentId: { type: String, required: true, index: true },
    clientId: { type: String, required: true, index: true },
    loanId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    outcome: { type: String, required: true },
    reasonCode: { type: String, default: '' },
  },
  { timestamps: true }
);

const agentQuerySchema = new mongoose.Schema(
  {
    queryId: { type: String, required: true, unique: true },
    agentId: { type: String, required: true, index: true },
    clientId: { type: String, required: true },
    loanId: { type: String, required: true },
    borrowerName: { type: String, required: true },
    issue: { type: String, required: true },
    deadlineDays: { type: Number, default: 3 },
    agentResponse: { type: String, default: '' },
    actionPlan: { type: String, default: '' },
    adminRemark: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Open', 'Responded', 'Resolved'],
      default: 'Open',
      index: true,
    },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: String, required: true },
    role: { type: String, required: true },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = {
  FollowUpLog: mongoose.model('FollowUpLog', followUpLogSchema),
  AgentQuery: mongoose.model('AgentQuery', agentQuerySchema),
  AuditLog: mongoose.model('AuditLog', auditLogSchema),
};
