const express = require('express');
const router = express.Router();
const productsController = require('../controllers/productsController');
const authenticateToken = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');
const { productValidation } = require('../validators/productValidator');
const { idParamValidation } = require('../middleware/validateParams');
const validate = require('../middleware/validate');

// Public routes (Read only)
router.get('/', productsController.getAllProducts);
router.get('/:id', idParamValidation, validate, productsController.getProductById);

// Admin-only routes (Create, Update, Deactivate)
router.post('/', authenticateToken, requireRole('admin'), productValidation, validate, productsController.createProduct);
router.put('/:id', authenticateToken, requireRole('admin'), idParamValidation, productValidation, validate, productsController.updateProduct);
router.patch('/:id/deactivate', authenticateToken, requireRole('admin'), idParamValidation, validate, productsController.deactivateProduct);

module.exports = router;
