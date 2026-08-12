const pool = require('../config/database');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// Get all users (Admin only)
const getAllUsers = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, full_name, email, phone, role, is_active, created_at FROM users ORDER BY id ASC'
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// Get single user by ID (Prevent IDOR)
const getUserById = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id, 10);

    if (isNaN(targetId)) {
      return res.status(400).json({ success: false, message: 'Invalid User ID format' });
    }

    // IDOR Protection Check: User can only view their own record unless they
    // are an admin. req.user.id is normalised to a Number in authenticate(),
    // so this comparison holds whether users.id is SERIAL or BIGSERIAL.
    if (req.user.role !== 'admin' && req.user.id !== targetId) {
      securityLog(SECURITY_EVENTS.IDOR_ATTEMPT, req, { resource: 'user', targetId });
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot access another user\'s personal data.'
      });
    }

    const result = await pool.query(
      'SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = $1',
      [targetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// Update user status (Admin only)
const updateUserStatus = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const { is_active } = req.body;

    if (isNaN(targetId) || typeof is_active !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Invalid parameters' });
    }

    const result = await pool.query(
      'UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, full_name, email, role, is_active',
      [is_active, targetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, {
      action: 'UPDATE_USER_STATUS',
      targetUserId: targetId,
      isActive: is_active
    });

    return res.status(200).json({ success: true, message: 'User status updated', data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, updateUserStatus };