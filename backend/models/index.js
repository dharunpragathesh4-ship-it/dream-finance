const User = require('./User');
const Agent = require('./Agent');
const Sector = require('./Sector');
const LoanCycle = require('./LoanCycle');
const Client = require('./Client');
const LoanRequest = require('./LoanRequest');
const Loan = require('./Loan');
const Receipt = require('./Receipt');
const {
  FollowUpLog,
  AgentQuery,
  AuditLog,
  AppSetting,
  NonPayment,
  ReassignmentHistory,
  Expenditure,
  BalanceLog,
  CapitalRecord,
  BadDebtRecord,
  FinancialReport,
  ForeclosureRecord,
} = require('./Operations');

module.exports = {
  User,
  Agent,
  Sector,
  LoanCycle,
  Client,
  LoanRequest,
  Loan,
  Receipt,
  FollowUpLog,
  AgentQuery,
  AuditLog,
  AppSetting,
  NonPayment,
  ReassignmentHistory,
  Expenditure,
  BalanceLog,
  CapitalRecord,
  BadDebtRecord,
  FinancialReport,
  ForeclosureRecord,
};
