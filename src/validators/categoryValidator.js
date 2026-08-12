const { body } = require('express-validator');

// Task 3: categories had no validation at all — a 3000-character name was
// accepted straight into the database.
const categoryValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Category name is required')
    .isLength({ max: 100 }).withMessage('Category name must be at most 100 characters'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters')
];

module.exports = { categoryValidation };
