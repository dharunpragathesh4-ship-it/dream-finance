// Seed starter admin & loan cycles into MongoDB: `node backend/seed.js`
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const { User, LoanCycle, Sector, Agent } = require('./models');

async function seed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Set MONGO_URI in .env before running seed.');
    process.exit(1);
  }

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const agentPasswordHash = await bcrypt.hash('agent123', 10);

  await User.updateOne(
    { username: 'admin' },
    {
      $setOnInsert: {
        username: 'admin',
        passwordHash: adminPasswordHash,
        role: 'admin',
        name: 'Dream Finance Admin',
      },
    },
    { upsert: true }
  );

  await User.updateOne(
    { username: 'senthil' },
    {
      $setOnInsert: {
        username: 'senthil',
        passwordHash: agentPasswordHash,
        role: 'agent',
        profileId: 'AGT-01',
        name: 'Senthil Kumar',
      },
    },
    { upsert: true }
  );

  await Agent.updateOne(
    { agentId: 'AGT-01' },
    {
      $setOnInsert: {
        agentId: 'AGT-01',
        name: 'Senthil Kumar',
        mobile: '+91 98421 54321',
        email: 'senthil@dreamfinancerms.com',
        assignedSectors: ['SEC-01', 'SEC-03'],
        status: 'Active',
      },
    },
    { upsert: true }
  );

  await Sector.updateOne(
    { sectorId: 'SEC-01' },
    {
      $setOnInsert: {
        sectorId: 'SEC-01',
        name: 'Pamban',
        locality: 'Pamban Island East',
        collectionDays: ['Monday', 'Thursday'],
        defaultAgentId: 'AGT-01',
      },
    },
    { upsert: true }
  );

  await LoanCycle.updateOne(
    { cycleId: 'CYC-01' },
    {
      $setOnInsert: {
        cycleId: 'CYC-01',
        name: 'Cycle A',
        principal: 12500,
        interest: 3500,
        tenureWeeks: 20,
        weeklyEmi: 800,
        description: 'Starter working-capital micro-loan for coastal households.',
      },
    },
    { upsert: true }
  );

  console.log('[Seed] Starter MongoDB records verified.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
