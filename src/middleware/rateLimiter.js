const rateLimit = require('express-rate-limit');

// Task 11: limits are configurable through environment variables so dev,
// testing and production can differ without touching the code.
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const WINDOW_MS = num(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const MAX = num(process.env.RATE_LIMIT_MAX, 100);
const LOGIN_WINDOW_MS = num(process.env.LOGIN_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const LOGIN_MAX = num(process.env.LOGIN_RATE_LIMIT_MAX, 5);

const generalLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});

// Stricter limit on login to slow down password guessing.
// skipSuccessfulRequests counts only failed attempts, so a legitimate user
// who signs in correctly is never locked out.
const loginLimiter = rateLimit({
  windowMs: LOGIN_WINDOW_MS,
  max: LOGIN_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.'
  }
});

module.exports = { generalLimiter, loginLimiter };
