const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// Task 7: role check. Must run after authenticate().
// 401 means "I don't know who you are", 403 means "I know you and you may not".
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      securityLog(SECURITY_EVENTS.FORBIDDEN_ROLE, req, { requiredRoles: allowedRoles });
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to perform this action.'
      });
    }

    next();
  };
};

module.exports = requireRole;
