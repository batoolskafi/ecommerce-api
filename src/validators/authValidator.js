const { body } = require('express-validator');

const registerValidation = [
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ max: 100 }).withMessage('Name too long'),
  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .isLength({ max: 72 }).withMessage('Password must be at most 72 characters'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 30 }).withMessage('Phone too long'),
  // SECURITY: "role" is intentionally rejected here. Public self-registration
  // must never let a caller choose their own role, otherwise anyone can
  // create an admin account and bypass every authorization check.
  body('role')
    .not().exists().withMessage('role cannot be set during registration')
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

module.exports = { registerValidation, loginValidation };