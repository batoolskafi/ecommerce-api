const jwt = require('jsonwebtoken');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// Task 6: reads "Authorization: Bearer <token>" and verifies it.
// Every failure returns the same generic 401 so the response never explains
// why the token was rejected.
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    securityLog(SECURITY_EVENTS.AUTH_MISSING_TOKEN, req);
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // pg returns BIGSERIAL columns as strings, so the id inside the token can
    // be either "7" or 7 depending on the schema. Normalising here keeps every
    // ownership check (`req.user.id === someNumber`) correct in both cases.
    req.user = { ...decoded, id: Number(decoded.id) };
    next();
  } catch (error) {
    // Log the failure type only — never the token itself.
    securityLog(SECURITY_EVENTS.AUTH_INVALID_TOKEN, req, { reason: error.name });
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.'
    });
  }
};

module.exports = authenticateToken;
