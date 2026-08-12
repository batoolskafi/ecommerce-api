const pool = require('../config/database');
const { securityLog, SECURITY_EVENTS } = require('../utils/securityLogger');

// 1. Get All Products
const getAllProducts = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.price, p.stock_quantity, p.sku, p.is_active,
              c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.id ASC`
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};

// 2. Get Product By ID
const getProductById = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid Product ID format' });
    }

    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.price, p.stock_quantity, p.sku, p.is_active, p.category_id,
              c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

// 3. Create Product (Admin Only)
const createProduct = async (req, res, next) => {
  try {
    const { category_id, name, description, price, stock_quantity, sku } = req.body;

    // Check SKU duplicate
    const skuCheck = await pool.query('SELECT id FROM products WHERE sku = $1', [sku]);
    if (skuCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'SKU already exists' });
    }

    const result = await pool.query(
      `INSERT INTO products (category_id, name, description, price, stock_quantity, sku)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [category_id, name, description || null, price, stock_quantity, sku]
    );

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, {
      action: 'CREATE_PRODUCT',
      productId: result.rows[0].id
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update Product (Admin Only)
const updateProduct = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid Product ID format' });
    }

    const { category_id, name, description, price, stock_quantity, sku } = req.body;

    const result = await pool.query(
      `UPDATE products
       SET category_id = $1, name = $2, description = $3, price = $4, stock_quantity = $5, sku = $6
       WHERE id = $7
       RETURNING *`,
      [category_id, name, description, price, stock_quantity, sku, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, { action: 'UPDATE_PRODUCT', productId });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

// 5. Deactivate Product (Admin Only)
const deactivateProduct = async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid Product ID format' });
    }

    const result = await pool.query(
      'UPDATE products SET is_active = false WHERE id = $1 RETURNING *',
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    securityLog(SECURITY_EVENTS.ADMIN_ACTION, req, { action: 'DEACTIVATE_PRODUCT', productId });

    return res.status(200).json({
      success: true,
      message: 'Product deactivated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deactivateProduct
};