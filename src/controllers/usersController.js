const pool = require("../config/database");
const crypto = require("crypto");

// simple hash helper (for training purposes — not real production security)
function hashPassword(plainPassword) {
  return crypto.createHash("sha256").update(plainPassword).digest("hex");
}

// GET all users
async function getUsers(req, res) {
  try {
    const result = await pool.query(`
      SELECT id, full_name, email, phone, role, is_active, created_at
      FROM users
      ORDER BY id DESC
    `);

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve users"
    });
  }
}

// GET single user by ID
async function getUserById(req, res) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const result = await pool.query(
      "SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = $1",
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve user"
    });
  }
}

// CREATE a new user
async function createUser(req, res) {
  try {
    const { full_name, email, phone, password, role } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "full_name, email and password are required"
      });
    }

    if (role && role !== "admin" && role !== "customer") {
      return res.status(400).json({
        success: false,
        message: "role must be either 'admin' or 'customer'"
      });
    }

    const password_hash = hashPassword(password);

    const result = await pool.query(`
      INSERT INTO users (full_name, email, phone, password_hash, role)
      VALUES ($1, $2, $3, $4, COALESCE($5, 'customer'))
      RETURNING id, full_name, email, phone, role, is_active, created_at
    `, [full_name, email, phone || null, password_hash, role]);

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to create user"
    });
  }
}

// ACTIVATE or DEACTIVATE a user
async function updateUserStatus(req, res) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const { is_active } = req.body;

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_active must be true or false"
      });
    }

    const result = await pool.query(`
      UPDATE users
      SET is_active = $1
      WHERE id = $2
      RETURNING id, full_name, email, phone, role, is_active, created_at
    `, [is_active, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: `User ${is_active ? "activated" : "deactivated"} successfully`,
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update user status"
    });
  }
}

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUserStatus
};