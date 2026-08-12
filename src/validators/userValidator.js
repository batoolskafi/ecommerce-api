const { body } = require('express-validator');

// Task 3: the status endpoint must only accept a real boolean.
const userStatusValidation = [
  body('is_active')
    .isBoolean().withMessage('is_active must be true or false')
    .toBoolean()
];

module.exports = { userStatusValidation };
