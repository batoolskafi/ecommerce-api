const pool = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// 1. Register User
const register = async (req, res, next) => {
  try {
    // SECURITY: role is deliberately NOT read from req.body. Every account
    // created through the public endpoint is a customer; promoting to admin
    // is a separate privileged operation.
    const { full_name, email, password, phone } = req.body;

    // Check if email already exists
    const userCheck = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered'
      });
    }

    // Hash password with bcrypt (salt round 12)
    const passwordHash = await bcrypt.hash(password, 12);

    // Insert new user — role is hard-coded, never taken from the request.
    const newUser = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'customer')
       RETURNING id, full_name, email, phone, role, is_active, created_at`,
      [full_name, email, passwordHash, phone || null]
    );

    securityLog(SECURITY_EVENTS.REGISTER_SUCCESS, req, { newUserId: newUser.rows[0].id });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: newUser.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// 2. Login User
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicit column list instead of SELECT * — password_hash is fetched
    // only for the comparison below and never leaves this function.
    const result = await pool.query(
      'SELECT id, role, is_active, password_hash FROM users WHERE email = $1',
      [email]
    );

    // One generic message for every failure path so the response never
    // reveals whether the email exists or the account is disabled.
    const invalidCredentials = (reason, userId) => {
      securityLog(SECURITY_EVENTS.LOGIN_FAILURE, req, { reason, userId });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    };

    if (result.rows.length === 0) {
      // Dummy compare keeps the response time constant for unknown accounts.
      await bcrypt.compare(password, '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva');
      return invalidCredentials('unknown_account', null);
    }

    const user = result.rows[0];

    // Compare bcrypt password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return invalidCredentials('bad_password', user.id);
    }

    // A deactivated account must not be able to log in.
    if (!user.is_active) {
      return invalidCredentials('inactive_account', user.id);
    }

    securityLog(SECURITY_EVENTS.LOGIN_SUCCESS, req, { userId: user.id });

    // Token carries the minimum only — no email or any other personal data,
    // because a JWT payload is base64, not encrypted.
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token
    });
  } catch (error) {
    next(error);
  }
};

// 3. Get Current User Profile (Protected)
const getMe = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };