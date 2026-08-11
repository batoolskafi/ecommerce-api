const errorHandler = (err, req, res, next) => {
  // Log full error internally for debugging
  console.error('[ERROR LOG]:', err);

  // Return generic error message without exposing Stack Trace or internal details
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message && statusCode !== 500 ? err.message : 'Internal server error'
  });
};

module.exports = errorHandler;