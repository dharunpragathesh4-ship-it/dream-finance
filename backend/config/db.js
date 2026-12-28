const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn('[DB] MONGO_URI not set in .env — running in static/frontend-only mode.');
    return false;
  }

  if (mongoose.connection.readyState === 1) return true;

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 8000,
  });

  isConnected = true;
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
  return true;
}

function getDbStatus() {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, getDbStatus };
