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

const appSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, required: true },
    tagline: { type: String, default: '' },
    regNo: { type: String, default: '' },
    branchAddress: { type: String, default: '' },
    helpline: { type: String, default: '' },
    email: { type: String, default: '' },
    lastReconciliationDate: { type: String, default: '' },
  },
  { timestamps: true }
);

const nonPaymentSchema = new mongoose.Schema(
  {
    nonPaymentId: { type: String, required: true, unique: true },
    loanId: { type: String, required: true, index: true },
    clientId: { type: String, required: true, index: true },
    agentId: { type: String, required: true, index: true },
    weekNumber: { type: Number, required: true },
    reason: { type: String, required: true },
    followUpDate: { type: String, required: true },
    remarks: { type: String, default: '' },
  },
  { timestamps: true }
);

const reassignmentHistorySchema = new mongoose.Schema(
  {
    reassignmentId: { type: String, required: true, unique: true },
    fromAgentId: { type: String, required: true, index: true },
    toAgentId: { type: String, required: true, index: true },
    sectorId: { type: String, required: true },
    reason: { type: String, default: '' },
    reassignedBy: { type: String, default: 'Admin' },
    reassignedDate: { type: String, required: true },
  },
  { timestamps: true }
);

const expenditureSchema = new mongoose.Schema(
  {
    expenseId: { type: String, required: true, unique: true, index: true },
    date: { type: String, required: true, index: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    mode: { type: String, default: 'Cash' },
    amount: { type: Number, required: true, min: 1 },
    agentId: { type: String, default: 'ADMIN', index: true },
    submittedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

const balanceLogSchema = new mongoose.Schema(
  {
    balanceLogId: { type: String, required: true, unique: true, index: true },
    month: { type: String, required: true, unique: true, index: true }, // YYYY-MM
    monthlyInterestRecovered: { type: Number, required: true, default: 0 },
    totalMonthlyExpenses: { type: Number, required: true, default: 0 },
    netBalance: { type: Number, required: true, default: 0 },
    notes: { type: String, default: '', trim: true },
    recordedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

const capitalRecordSchema = new mongoose.Schema(
  {
    capitalId: { type: String, required: true, unique: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    financialYear: { type: String, required: true, index: true }, // e.g. 2026-27
    type: { type: String, enum: ['Infusion', 'Withdrawal'], default: 'Infusion' },
    amount: { type: Number, required: true, min: 1 },
    source: { type: String, default: 'Owner Capital', trim: true },
    notes: { type: String, default: '', trim: true },
    recordedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

const badDebtRecordSchema = new mongoose.Schema(
  {
    badDebtId: { type: String, required: true, unique: true, index: true },
    loanId: { type: String, required: true, unique: true, index: true }, // Prevents duplicate bad debt per loan
    clientId: { type: String, required: true, index: true },
    recognizedDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    financialYear: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true },
    recordedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

const financialReportSchema = new mongoose.Schema(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    reportType: { type: String, enum: ['ANNUAL_CAPITAL', 'NET_PROFIT'], required: true, index: true },
    periodType: { type: String, enum: ['FY', 'Yearly', 'Quarterly', 'Monthly'], required: true },
    periodKey: { type: String, required: true, index: true }, // e.g. 2026-27, 2026, 2026-Q4, 2026-12
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    totalCapital: { type: Number, default: 0 },
    interestRecovered: { type: Number, default: 0 },
    annualInterestReturnPct: { type: Number, default: 0 },
    totalCompanyExpenses: { type: Number, default: 0 },
    badDebtLosses: { type: Number, default: 0 },
    netProfit: { type: Number, default: 0 },
    notes: { type: String, default: '', trim: true },
    generatedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

financialReportSchema.index({ reportType: 1, periodType: 1, periodKey: 1 }, { unique: true });

const foreclosureRecordSchema = new mongoose.Schema(
  {
    foreclosureId: { type: String, required: true, unique: true, index: true },
    loanId: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    agentId: { type: String, required: true, index: true },
    foreclosedDate: { type: String, required: true, index: true },
    remainingWeeksSettled: { type: Number, required: true, default: 0 },
    principalSettled: { type: Number, required: true, default: 0 },
    interestSettled: { type: Number, required: true, default: 0 },
    totalSettlementAmount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ['Cash', 'UPI', 'Bank Transfer'], default: 'Cash' },
    referenceId: { type: String, default: '' },
    receiptNo: { type: String, required: true },
    closureCertificateNo: { type: String, required: true },
    remarks: { type: String, default: '' },
    processedBy: { type: String, default: 'Administrator' },
  },
  { timestamps: true }
);

module.exports = {
  FollowUpLog: mongoose.model('FollowUpLog', followUpLogSchema),
  AgentQuery: mongoose.model('AgentQuery', agentQuerySchema),
  AuditLog: mongoose.model('AuditLog', auditLogSchema),
  AppSetting: mongoose.model('AppSetting', appSettingSchema),
  NonPayment: mongoose.model('NonPayment', nonPaymentSchema),
  ReassignmentHistory: mongoose.model('ReassignmentHistory', reassignmentHistorySchema),
  Expenditure: mongoose.model('Expenditure', expenditureSchema),
  BalanceLog: mongoose.model('BalanceLog', balanceLogSchema),
  CapitalRecord: mongoose.model('CapitalRecord', capitalRecordSchema),
  BadDebtRecord: mongoose.model('BadDebtRecord', badDebtRecordSchema),
  FinancialReport: mongoose.model('FinancialReport', financialReportSchema),
  ForeclosureRecord: mongoose.model('ForeclosureRecord', foreclosureRecordSchema),
};
