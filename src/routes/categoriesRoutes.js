const express = require('express');
const router = express.Router();
const categoriesController = require('../controllers/categoriesController');
const authenticateToken = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');
const { categoryValidation } = require('../validators/categoryValidator');
const { idParamValidation } = require('../middleware/validateParams');
const validate = require('../middleware/validate');

// Public routes
router.get('/', categoriesController.getAllCategories);
router.get('/:id', idParamValidation, validate, categoriesController.getCategoryById);

// Admin-only routes
router.post('/', authenticateToken, requireRole('admin'), categoryValidation, validate, categoriesController.createCategory);
router.put('/:id', authenticateToken, requireRole('admin'), idParamValidation, categoryValidation, validate, categoriesController.updateCategory);

module.exports = router;
