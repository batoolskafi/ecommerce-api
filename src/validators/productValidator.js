const { body } = require('express-validator');

// Task 3 + Task 13: every free-text field has a maximum length. Long values
// are rejected before they reach the database, which also limits how large a
// stored XSS payload can be.
const productValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Product name is required')
    .isLength({ max: 150 }).withMessage('Product name too long'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 2000 }).withMessage('Description must be at most 2000 characters'),
  body('price')
    .isFloat({ gt: 0 }).withMessage('Price must be greater than zero'),
  body('stock_quantity')
    .isInt({ min: 0 }).withMessage('Stock quantity cannot be negative'),
  body('category_id')
    .isInt({ gt: 0 }).withMessage('Valid Category ID is required'),
  body('sku')
    .trim()
    .notEmpty().withMessage('SKU is required')
    .isLength({ max: 50 }).withMessage('SKU must be at most 50 characters')
];

module.exports = { productValidation };
