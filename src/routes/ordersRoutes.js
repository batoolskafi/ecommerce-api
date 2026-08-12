const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/ordersController');
const authenticateToken = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { idParamValidation } = require('../middleware/validateParams');
const {
  createOrderValidation,
  updateOrderStatusValidation
} = require('../validators/orderValidator');

// No anonymous access to orders at all.
router.use(authenticateToken);

// Ownership / role checks happen inside the controller (see getOrderById).
router.post('/', createOrderValidation, validate, ordersController.createOrder);
router.get('/', ordersController.getOrders);
router.get('/:id', idParamValidation, validate, ordersController.getOrderById);

// Changing an order's status is an administrative action.
router.patch(
  '/:id/status',
  requireRole('admin'),
  idParamValidation,
  updateOrderStatusValidation,
  validate,
  ordersController.updateOrderStatus
);

module.exports = router;
