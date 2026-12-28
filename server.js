// Dream Finance System - Express REST API + React Static Server
require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { connectDB, getDbStatus } = require('./backend/config/db');
const { errorHandler } = require('./backend/middleware/errorHandler');
const authRoutes = require('./backend/routes/authRoutes');
const loanRoutes = require('./backend/routes/loanRoutes');
const adminRoutes = require('./backend/routes/adminRoutes');
const agentRoutes = require('./backend/routes/agentRoutes');
const stateRoutes = require('./backend/routes/stateRoutes');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const distDir = path.join(__dirname, 'dist');

// Security & JSON parsing middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Rate-limit API routes
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Ensure DB connection before any /api route (including /api/health)
app.use('/api', async (req, res, next) => {
  try {
    const ok = await connectDB();
    if (!ok && req.path !== '/health') {
      return res.status(500).json({ error: 'MONGO_URI environment variable is not set on server.' });
    }
    return next();
  } catch (err) {
    console.error('[DB] Connection failed:', err.message);
    if (req.path === '/health') return next();
    return res.status(500).json({ error: `Database connection failed: ${err.message}` });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    db: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/state', stateRoutes);

// Serve built React static frontend files (local Node server only; Vercel CDN serves dist/)
if (!process.env.VERCEL) {
  app.use(express.static(distDir));
  app.use('/assets', express.static(path.join(__dirname, 'assets')));

  // Fallback to dist/index.html for single page application routing
  app.use((req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });
}

// Centralized API error handler
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[DB] Initial connection failed:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`Dream Finance System - MERN Backend & React App`);
    console.log(`Serving Rameswaram Micro-Finance at: http://localhost:${PORT}`);
    console.log(`======================================================\n`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
