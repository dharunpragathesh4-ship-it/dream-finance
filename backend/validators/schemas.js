const { z } = require('zod');

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const collectEmiSchema = z.object({
  loanId: z.string().min(1),
  weekNumber: z.number().int().positive(),
  mode: z.enum(['Cash', 'UPI', 'Bank Transfer']),
  amount: z.number().positive().optional(),
  denominations: z.record(z.string(), z.number().int().nonnegative()).optional(),
  referenceId: z.string().optional().default(''),
  idempotencyKey: z.string().min(8).optional(),
});

const nonPaymentSchema = z.object({
  loanId: z.string().min(1),
  weekNumber: z.number().int().positive(),
  reason: z.string().min(2),
  followUpDate: z.string().min(4),
  remarks: z.string().optional().default(''),
});

const submitLoanRequestSchema = z.object({
  sectorId: z.string().min(1),
  cycleId: z.string().min(1),
  principal: z.number().positive().optional(),
  clientData: z.object({
    name: z.string().min(2),
    mobile: z.string().min(8),
    address: z.string().optional().default(''),
    occupation: z.string().optional().default(''),
  }),
  checklist: z
    .object({
      aadhaarVerified: z.boolean().default(false),
      rationCardVerified: z.boolean().default(false),
      bankPassbookVerified: z.boolean().default(false),
    })
    .optional(),
  kyc: z
    .object({
      aadhaarLast4: z.string().max(4).optional().default(''),
      bankAccountLast4: z.string().max(4).optional().default(''),
    })
    .optional(),
  visit: z
    .object({
      fieldNote: z.string().optional().default(''),
    })
    .optional(),
});

const approveRequestSchema = z.object({
  disbursementMode: z.string().min(1).default('Direct Bank Transfer'),
  disbursementRef: z.string().min(1).default('NEFT-RMS-8921'),
});

const rejectRequestSchema = z.object({
  reason: z.string().min(2),
});

const addCycleSchema = z.object({
  name: z.string().min(2),
  principal: z.number().positive(),
  interest: z.number().nonnegative(),
  tenureWeeks: z.number().int().positive(),
  weeklyEmi: z.number().positive(),
  description: z.string().optional().default(''),
});

const addAgentSchema = z.object({
  name: z.string().min(2),
  mobile: z.string().min(8),
  email: z.string().email().optional().or(z.literal('')),
  assignedSectors: z.array(z.string()).default([]),
});

const addSectorSchema = z.object({
  name: z.string().min(2),
  locality: z.string().min(2),
  collectionDays: z.array(z.string()).min(1),
  defaultAgentId: z.string().min(1),
});

const followUpSchema = z.object({
  clientId: z.string().min(1),
  loanId: z.string().min(1),
  type: z.string().min(2),
  outcome: z.string().min(2),
  reasonCode: z.string().optional().default(''),
});

const agentQuerySchema = z.object({
  agentId: z.string().min(1),
  clientId: z.string().min(1),
  loanId: z.string().min(1),
  borrowerName: z.string().min(2),
  issue: z.string().min(2),
  deadlineDays: z.number().int().positive().default(3),
});

const expenditureSchema = z.object({
  date: z.string().min(4),
  category: z.string().min(1),
  description: z.string().optional().default(''),
  mode: z.string().optional().default('Cash'),
  amount: z.number().positive(),
});

const balanceLogSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'),
  notes: z.string().max(500).optional().default(''),
});

const capitalRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  type: z.enum(['Infusion', 'Withdrawal']).default('Infusion'),
  amount: z.number().positive('Amount must be greater than 0'),
  source: z.string().min(1).max(120).optional().default('Owner Capital'),
  notes: z.string().max(500).optional().default(''),
});

const badDebtSchema = z.object({
  loanId: z.string().min(1, 'Loan ID is required'),
  recognizedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  amount: z.number().positive('Bad debt amount must be greater than 0'),
  reason: z.string().min(2, 'Reason is required').max(500),
});

const financialReportSnapshotSchema = z.object({
  reportType: z.enum(['ANNUAL_CAPITAL', 'NET_PROFIT']),
  periodType: z.enum(['FY', 'Yearly', 'Quarterly', 'Monthly']),
  periodKey: z.string().min(4).max(20),
  startDate: z.string().optional().default(''),
  endDate: z.string().optional().default(''),
  notes: z.string().max(500).optional().default(''),
});

const forecloseLoanSchema = z.object({
  loanId: z.string().min(1, 'Loan ID is required'),
  mode: z.enum(['Cash', 'UPI', 'Bank Transfer']).default('Cash'),
  referenceId: z.string().optional().default(''),
  remarks: z.string().max(500).optional().default('Force closed - all remaining EMIs paid in full'),
  idempotencyKey: z.string().min(8).optional(),
});

module.exports = {
  loginSchema,
  collectEmiSchema,
  nonPaymentSchema,
  submitLoanRequestSchema,
  approveRequestSchema,
  rejectRequestSchema,
  addCycleSchema,
  addAgentSchema,
  addSectorSchema,
  followUpSchema,
  agentQuerySchema,
  expenditureSchema,
  balanceLogSchema,
  capitalRecordSchema,
  badDebtSchema,
  financialReportSnapshotSchema,
  forecloseLoanSchema,
};
