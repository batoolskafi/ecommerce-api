const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productsRoutes = require('./routes/productsRoutes');
const categoriesRoutes = require('./routes/categoriesRoutes');
const usersRoutes = require('./routes/usersRoutes');

// Import Error Handler
const errorHandler = require('./middleware/errorHandler');

const app = express();

// 1. Task 9: Security Headers with Helmet
app.use(helmet());

// 2. Task 10: Restricted CORS Policy
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 3. Task 11: Rate Limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { success: false, message: 'Too many requests from this IP, please try again later.' }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { success: false, message: 'Too many login attempts. Please try again after 15 minutes.' }
});

// Middleware
app.use(express.json({ limit: '10kb' })); // Body parser with size limit for DoS protection

// Apply Rate Limiters
app.use('/api/', generalLimiter);
app.use('/api/auth/login', loginLimiter);

// 4. Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/users', usersRoutes);

// 5. Task 12: 404 Handler for Undefined Endpoints
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// 6. Task 12: Global Centralized Error Handler
app.use(errorHandler);

module.exports = app;