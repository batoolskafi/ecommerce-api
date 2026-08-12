const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productsRoutes = require('./routes/productsRoutes');
const categoriesRoutes = require('./routes/categoriesRoutes');
const usersRoutes = require('./routes/usersRoutes');
const ordersRoutes = require('./routes/ordersRoutes');

// Import Middleware
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { generalLimiter, loginLimiter } = require('./middleware/rateLimiter');

const app = express();

// Behind a proxy the real client IP arrives in X-Forwarded-For; without this
// the rate limiter would count every request against the proxy's IP.
// Enabled in production only, since trusting the header locally would let
// anyone spoof their IP and bypass the limit.
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);

// 1. Task 9: Security Headers with Helmet (before any route)
app.use(helmet());

// 2. Task 10: Restricted CORS Policy.
// Origins come from the environment so dev and production differ without a
// code change. Never "*", because the API serves authenticated data.
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser with a size limit so a huge payload cannot exhaust memory.
app.use(express.json({ limit: '10kb' }));

// 3. Task 11: Rate Limiting — general cap plus a stricter one on login.
app.use('/api/', generalLimiter);
app.use('/api/auth/login', loginLimiter);

// 4. Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', ordersRoutes);

// 5. Task 12: 404 handler for undefined endpoints
app.use(notFound);

// 6. Task 12: global centralized error handler (must be last)
app.use(errorHandler);

module.exports = app;
