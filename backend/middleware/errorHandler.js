function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function errorHandler(err, req, res, next) {
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'Duplicate record conflict',
      fields: Object.keys(err.keyPattern || {}),
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[API Error]', err);
  }

  return res.status(statusCode).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = { asyncHandler, AppError, errorHandler };
