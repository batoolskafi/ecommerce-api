const pool = require('../config/database');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

const ORDER_COLUMNS = 'id, user_id, status, total_amount, shipping_address, notes, created_at';

// POST /api/orders — an authenticated user creates an order for themself.
// user_id comes from the verified token, never from the request body.
const createOrder = async (req, res, next) => {
  try {
    const { total_amount, shipping_address, notes, status = 'pending' } = req.body;

    const result = await pool.query(
      `INSERT INTO orders (user_id, status, total_amount, shipping_address, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${ORDER_COLUMNS}`,
      [req.user.id, status, total_amount, shipping_address, notes || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders — an admin sees every order, a customer only their own.
// The filter is applied in the SQL query, not after fetching everything.
const getOrders = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';

    const result = isAdmin
      ? await pool.query(`SELECT ${ORDER_COLUMNS} FROM orders ORDER BY id DESC`)
      : await pool.query(
        `SELECT ${ORDER_COLUMNS} FROM orders WHERE user_id = $1 ORDER BY id DESC`,
        [req.user.id]
      );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id — Task 8 (IDOR).
// Ownership is decided by comparing the stored user_id against req.user.id
// from the token; the presence of a token alone is not enough.
const getOrderById = async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);

    const result = await pool.query(
      `SELECT ${ORDER_COLUMNS} FROM orders WHERE id = $1`,
      [orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const order = result.rows[0];
    const isAdmin = req.user.role === 'admin';
    // Number() on both sides: pg returns BIGINT columns as strings.
    const isOwner = Number(order.user_id) === req.user.id;

    if (!isAdmin && !isOwner) {
      securityLog(SECURITY_EVENTS.IDOR_ATTEMPT, req, { resource: 'order', targetId: orderId });
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot access another user\'s order.'
      });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/orders/:id/status — admin only.
const updateOrderStatus = async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    const result = await pool.query(
      `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING ${ORDER_COLUMNS}`,
      [status, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, {
      action: 'UPDATE_ORDER_STATUS',
      orderId,
      newStatus: status
    });

    return res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, getOrders, getOrderById, updateOrderStatus };
