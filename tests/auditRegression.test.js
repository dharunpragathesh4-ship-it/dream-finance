const test = require('node:test');
const assert = require('node:assert/strict');

const { getJwtSecret } = require('../backend/middleware/auth');
const { allocateCollectionPayment, generateEntityId, allocateUniqueClosureCertificateNo } = require('../backend/services/financeService');
const { Loan, LoanRequest, AgentQuery, AuditLog } = require('../backend/models');
const loanRoutes = require('../backend/routes/loanRoutes');
const agentRoutes = require('../backend/routes/agentRoutes');

function findHandler(router, method, path) {
  const layer = router.stack.find((l) => l.route && l.route.path === path && l.route.methods[method]);
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function invokeHandler(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(c) {
        this.statusCode = c;
        return this;
      },
      json(b) {
        resolve({ err: null, statusCode: this.statusCode, body: b });
        return this;
      },
    };
    handler(req, res, (err) => resolve({ err, statusCode: err?.statusCode || 500, body: null }));
  });
}

test('DF-001: getJwtSecret fails closed in production when JWT_SECRET is missing', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevSecret = process.env.JWT_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable is required in production/);

    process.env.JWT_SECRET = '   ';
    assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable is required in production/);

    process.env.JWT_SECRET = 'test-prod-secret';
    assert.equal(getJwtSecret(), 'test-prod-secret');
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
});

test('DF-002: agent ownership and query status controls', async () => {
  const disburseHandler = findHandler(loanRoutes, 'post', '/requests/:requestId/agent-disburse');
  const queryPatchHandler = findHandler(agentRoutes, 'patch', '/queries/:queryId');

  const origReqFindOne = LoanRequest.findOne;
  const origQueryFindOne = AgentQuery.findOne;
  const origAuditCreate = AuditLog.create;

  try {
    AuditLog.create = async () => ({});
    LoanRequest.findOne = async () => ({
      requestId: 'REQ-1',
      agentId: 'AGT-02',
      status: 'Awaiting Agent Disbursement',
      disbursementMode: 'Cash',
      save: async () => {},
    });

    const crossDisburse = await invokeHandler(disburseHandler, {
      params: { requestId: 'REQ-1' },
      user: { role: 'agent', profileId: 'AGT-01', name: 'Doss' },
      body: {},
    });
    assert.equal(crossDisburse.err?.statusCode, 403);

    const ownDisburse = await invokeHandler(disburseHandler, {
      params: { requestId: 'REQ-1' },
      user: { role: 'agent', profileId: 'AGT-02', name: 'Vinith' },
      body: {},
    });
    assert.equal(ownDisburse.err, null);
    assert.equal(ownDisburse.body.request.status, 'Pending Admin Verification');

    AgentQuery.findOne = async () => ({
      queryId: 'QRY-1',
      agentId: 'AGT-02',
      status: 'Open',
      save: async () => {},
    });

    const crossQuery = await invokeHandler(queryPatchHandler, {
      params: { queryId: 'QRY-1' },
      user: { role: 'agent', profileId: 'AGT-01' },
      body: { agentResponse: 'test' },
    });
    assert.equal(crossQuery.err?.statusCode, 403);

    const agentResolve = await invokeHandler(queryPatchHandler, {
      params: { queryId: 'QRY-1' },
      user: { role: 'agent', profileId: 'AGT-02' },
      body: { status: 'Resolved' },
    });
    assert.equal(agentResolve.err?.statusCode, 403);

    const adminResolve = await invokeHandler(queryPatchHandler, {
      params: { queryId: 'QRY-1' },
      user: { role: 'admin', name: 'Admin' },
      body: { status: 'Resolved', adminRemark: 'OK' },
    });
    assert.equal(adminResolve.err, null);
    assert.equal(adminResolve.body.query.status, 'Resolved');
  } finally {
    LoanRequest.findOne = origReqFindOne;
    AgentQuery.findOne = origQueryFindOne;
    AuditLog.create = origAuditCreate;
  }
});

test('DF-003: principal-first allocation reconciles all 3 loan products with partial payments', () => {
  const products = [
    [10200, 875, 16],
    [12500, 875, 20],
    [25000, 1050, 32],
  ];

  for (const [principal, weeklyEmi, tenureWeeks] of products) {
    const totalPayable = weeklyEmi * tenureWeeks;
    const loan = {
      principal,
      interest: totalPayable - principal,
      totalPayable,
      tenureWeeks,
      weeklyEmi,
      principalRecovered: 0,
      amountRecovered: 0,
      schedule: Array.from({ length: tenureWeeks }, (_, i) => ({
        weekNumber: i + 1,
        amountDue: weeklyEmi,
      })),
    };

    // Partial payment on week 1
    const p1 = allocateCollectionPayment({ loan, slot: loan.schedule[0], amount: 400 });
    loan.principalRecovered += p1.principalComponent;
    loan.amountRecovered += 400;

    const p2 = allocateCollectionPayment({ loan, slot: loan.schedule[0], amount: weeklyEmi - 400 });
    loan.principalRecovered += p2.principalComponent;
    loan.amountRecovered += weeklyEmi - 400;

    for (let w = 2; w <= tenureWeeks; w++) {
      const res = allocateCollectionPayment({ loan, slot: loan.schedule[w - 1], amount: weeklyEmi });
      loan.principalRecovered += res.principalComponent;
      loan.amountRecovered += weeklyEmi;
    }

    assert.equal(loan.principalRecovered, principal);
    assert.equal(loan.amountRecovered, totalPayable);
  }
});

test('DF-005: loan request workflow enforces valid state transitions', async () => {
  const acceptHandler = findHandler(loanRoutes, 'post', '/requests/:requestId/accept');
  const rejectHandler = findHandler(loanRoutes, 'post', '/requests/:requestId/reject');
  const origReqFindOne = LoanRequest.findOne;
  const origAuditCreate = AuditLog.create;

  try {
    AuditLog.create = async () => ({});
    LoanRequest.findOne = async () => ({ requestId: 'REQ-1', status: 'Approved', save: async () => {} });

    const badAccept = await invokeHandler(acceptHandler, {
      params: { requestId: 'REQ-1' },
      user: { role: 'admin', name: 'Admin' },
      body: {},
    });
    assert.equal(badAccept.err?.statusCode, 409);

    const badReject = await invokeHandler(rejectHandler, {
      params: { requestId: 'REQ-1' },
      user: { role: 'admin', name: 'Admin' },
      body: { reason: 'Late' },
    });
    assert.equal(badReject.err?.statusCode, 409);

    LoanRequest.findOne = async () => ({ requestId: 'REQ-1', status: 'Pending Admin Verification', save: async () => {} });
    const okReject = await invokeHandler(rejectHandler, {
      params: { requestId: 'REQ-1' },
      user: { role: 'admin', name: 'Admin' },
      body: { reason: 'Missing KYC' },
    });
    assert.equal(okReject.err, null);
    assert.equal(okReject.body.request.status, 'Rejected');
  } finally {
    LoanRequest.findOne = origReqFindOne;
    AuditLog.create = origAuditCreate;
  }
});

test('DF-006: generateEntityId produces unique IDs', () => {
  const ids = new Set();
  for (let i = 0; i < 5000; i++) {
    ids.add(generateEntityId('LN'));
  }
  assert.equal(ids.size, 5000);
});

test('DF-007: non-payment route appends follow-up history without overwriting earlier entries', async () => {
  const npHandler = findHandler(loanRoutes, 'post', '/non-payment');
  const origLoanFindOne = Loan.findOne;
  const origAuditCreate = AuditLog.create;

  try {
    AuditLog.create = async () => ({});
    const slot = {
      weekNumber: 2,
      status: 'Due',
      nonPaymentReason: 'First reason',
      followUpDate: '2027-01-05',
      nonPaymentHistory: [{ reason: 'First reason', followUpDate: '2027-01-05', remarks: '' }],
    };
    Loan.findOne = async () => ({
      loanId: 'LN-1',
      agentId: 'AGT-01',
      schedule: [slot],
      save: async () => {},
    });

    const res = await invokeHandler(npHandler, {
      user: { role: 'agent', profileId: 'AGT-01', name: 'Doss' },
      body: { loanId: 'LN-1', weekNumber: 2, reason: 'Second reason', followUpDate: '2027-01-12', remarks: 'Called again' },
    });
    assert.equal(res.err, null);
    assert.equal(slot.nonPaymentReason, 'Second reason');
    assert.equal(slot.nonPaymentHistory.length, 2);
    assert.equal(slot.nonPaymentHistory[0].reason, 'First reason');
    assert.equal(slot.nonPaymentHistory[1].reason, 'Second reason');
  } finally {
    Loan.findOne = origLoanFindOne;
    AuditLog.create = origAuditCreate;
  }
});

test('DF-009: allocateUniqueClosureCertificateNo retries on collision and returns unique value', async () => {
  const origExists = Loan.exists;
  let calls = 0;
  try {
    Loan.exists = async () => {
      calls += 1;
      return calls === 1 ? { _id: 'dup' } : null;
    };
    const cert = await allocateUniqueClosureCertificateNo('2027');
    assert.match(cert, /^DFC-CLS-2027-[A-F0-9]{8}$/);
    assert.equal(calls, 2);
  } finally {
    Loan.exists = origExists;
  }
});
