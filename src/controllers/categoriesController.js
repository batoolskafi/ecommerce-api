const pool = require('../config/database');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// Get All Categories
const getAllCategories = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// Get Category By ID
const getCategoryById = async (req, res, next) => {
  try {
    const categoryId = parseInt(req.params.id, 10);
    if (isNaN(categoryId)) {
      return res.status(400).json({ success: false, message: 'Invalid Category ID format' });
    }

    const result = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// Create Category
const createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const nameCheck = await pool.query('SELECT id FROM categories WHERE name = $1', [name]);
    if (nameCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Category name already exists' });
    }

    const result = await pool.query(
      'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *',
      [name, description || null]
    );

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, {
      action: 'CREATE_CATEGORY',
      categoryId: result.rows[0].id
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// Update Category
const updateCategory = async (req, res, next) => {
  try {
    const categoryId = parseInt(req.params.id, 10);
    const { name, description } = req.body;

    if (isNaN(categoryId)) {
      return res.status(400).json({ success: false, message: 'Invalid Category ID format' });
    }

    const result = await pool.query(
      'UPDATE categories SET name = $1, description = $2 WHERE id = $3 RETURNING *',
      [name, description, categoryId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, { action: 'UPDATE_CATEGORY', categoryId });

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory
};