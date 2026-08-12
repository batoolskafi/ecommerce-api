const { param } = require('express-validator');

// Task 4: a route :id must be a positive integer, checked before any query
// reaches the database. isInt() rejects "abc", "5abc" and "-1" alike, unlike
// parseInt() which silently accepts "5abc" as 5.
const idParamValidation = [
  param('id')
    .isInt({ min: 1 }).withMessage('id must be a positive integer')
    .toInt()
];

module.exports = { idParamValidation };
