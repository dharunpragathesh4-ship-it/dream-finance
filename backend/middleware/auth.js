const jwt = require('jsonwebtoken');

let warnedDevFallback = false;

function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  if (!warnedDevFallback) {
    warnedDevFallback = true;
    console.warn('[Auth] JWT_SECRET is not set; using local development fallback secret.');
  }
  return 'dream-finance-dev-secret-change-in-prod';
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    return next();
  };
}

module.exports = { getJwtSecret, requireAuth, requireRole };
