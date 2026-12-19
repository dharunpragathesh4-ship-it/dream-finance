// Explicitly creates all MongoDB collections and syncs their indexes
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const models = require('./models');

async function initCollections() {
  const entries = Object.entries(models);
  for (const [name, Model] of entries) {
    await Model.createCollection();
    await Model.syncIndexes();
    console.log(`[DB] Collection ready & indexes synced: ${Model.collection.collectionName} (${name})`);
  }
}

if (require.main === module) {
  (async () => {
    const connected = await connectDB();
    if (!connected) {
      console.error('Set MONGO_URI in .env before running db:init.');
      process.exit(1);
    }
    await initCollections();
    await mongoose.disconnect();
    console.log('[DB] All collections initialized successfully.');
  })().catch((err) => {
    console.error('[DB] Initialization failed:', err);
    process.exit(1);
  });
}

module.exports = { initCollections };
