const express = require('express');
const router = express.Router();
const usersController = require('../controllers/usersController');
const authenticateToken = require('../middleware/authenticate');
const requireRole = require('../middleware/authorize');
const { userStatusValidation } = require('../validators/userValidator');
const { idParamValidation } = require('../middleware/validateParams');
const validate = require('../middleware/validate');

// All user routes require login
router.use(authenticateToken);

// Get all users -> Admin only
router.get('/', requireRole('admin'), usersController.getAllUsers);

// Get user by ID -> Protected by IDOR logic inside controller
router.get('/:id', idParamValidation, validate, usersController.getUserById);

// Update user status -> Admin only
router.patch('/:id/status', requireRole('admin'), idParamValidation, userStatusValidation, validate, usersController.updateUserStatus);

module.exports = router;
