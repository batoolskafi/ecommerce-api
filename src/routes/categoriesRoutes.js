const express = require('express');
const router = express.Router();
const categoriesController = require('../controllers/categoriesController');
const authenticateToken = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');

// Public routes
router.get('/', categoriesController.getAllCategories);
router.get('/:id', categoriesController.getCategoryById);

// Admin-only routes
router.post('/', authenticateToken, requireRole('admin'), categoriesController.createCategory);
router.put('/:id', authenticateToken, requireRole('admin'), categoriesController.updateCategory);

module.exports = router;