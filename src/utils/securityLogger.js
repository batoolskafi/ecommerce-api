/**
 * Task 14 — Secure security-event logging.
 *
 * Records the events that matter for an audit trail: failed logins,
 * unauthorized access attempts, IDOR attempts and administrative actions.
 *
 * Never logs passwords, password hashes, full JWTs, DATABASE_URL, JWT_SECRET
 * or API keys. Any field whose name matches the deny-list below is replaced
 * with [REDACTED] before the entry is printed.
 */

const SECURITY_EVENTS = {
  REGISTER_SUCCESS: 'REGISTER_SUCCESS',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  AUTH_MISSING_TOKEN: 'AUTH_MISSING_TOKEN',
  AUTH_INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
  FORBIDDEN_ROLE: 'FORBIDDEN_ROLE',
  IDOR_ATTEMPT: 'IDOR_ATTEMPT',
  VALIDATION_REJECTED: 'VALIDATION_REJECTED',
  ADMIN_ACTION: 'ADMIN_ACTION'
};

const FORBIDDEN_KEYS = new Set([
  'password',
  'newpassword',
  'currentpassword',
  'password_hash',
  'passwordhash',
  'token',
  'accesstoken',
  'authorization',
  'jwt',
  'jwt_secret',
  'database_url',
  'connectionstring',
  'apikey',
  'api_key',
  'secret'
]);

function redact(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 3) return '[truncated]';

  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redact(item, depth + 1));

  if (typeof value === 'object') {
    const output = {};
    for (const [key, item] of Object.entries(value)) {
      output[key] = FORBIDDEN_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : redact(item, depth + 1);
    }
    return output;
  }

  if (typeof value === 'string' && value.length > 200) return `${value.slice(0, 200)}...`;
  return value;
}

function securityLog(event, req, extra = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    event,
    method: req && req.method,
    path: req && req.originalUrl ? req.originalUrl.split('?')[0] : undefined,
    ip: req && req.ip,
    userId: req && req.user ? req.user.id : undefined,
    userRole: req && req.user ? req.user.role : undefined,
    ...redact(extra)
  };

  const line = `[SECURITY] ${JSON.stringify(entry)}`;
  const isAlert = /FAILURE|FORBIDDEN|INVALID|IDOR|MISSING/.test(event);
  if (isAlert) {
    console.warn(line);
  } else {
    console.log(line);
  }
}

module.exports = { securityLog, SECURITY_EVENTS, redact };
