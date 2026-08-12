const { body } = require('express-validator');

// Matches the CHECK constraint on orders.status in the database.
const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

// Task 3 + Task 8.
// Note what is NOT accepted here: user_id. The owner of an order is taken
// from the JWT in the controller, never from the request body — otherwise
// any caller could create an order in someone else's name.
const createOrderValidation = [
  body('total_amount')
    .isFloat({ gt: 0 }).withMessage('total_amount must be greater than zero')
    .toFloat(),
  body('shipping_address')
    .trim()
    .notEmpty().withMessage('shipping_address is required')
    .isLength({ min: 10 }).withMessage('shipping_address must be at least 10 characters')
    .isLength({ max: 500 }).withMessage('shipping_address must be at most 500 characters'),
  body('notes')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 }).withMessage('notes must be at most 1000 characters'),
  body('status')
    .optional()
    .isIn(ORDER_STATUSES)
    .withMessage(`status must be one of: ${ORDER_STATUSES.join(', ')}`),
  body('user_id')
    .not().exists().withMessage('user_id cannot be set; the order belongs to the authenticated user')
];

const updateOrderStatusValidation = [
  body('status')
    .isIn(ORDER_STATUSES)
    .withMessage(`status must be one of: ${ORDER_STATUSES.join(', ')}`)
];

module.exports = { createOrderValidation, updateOrderStatusValidation, ORDER_STATUSES };
