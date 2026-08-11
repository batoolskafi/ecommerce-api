const { body } = require('express-validator');

const productValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Product name is required')
    .isLength({ max: 150 }).withMessage('Product name too long'),
  body('price')
    .isFloat({ gt: 0 }).withMessage('Price must be greater than zero'),
  body('stock_quantity')
    .isInt({ min: 0 }).withMessage('Stock quantity cannot be negative'),
  body('category_id')
    .isInt({ gt: 0 }).withMessage('Valid Category ID is required'),
  body('sku')
    .trim()
    .notEmpty().withMessage('SKU is required')
];

module.exports = { productValidation };