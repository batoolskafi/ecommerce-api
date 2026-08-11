const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Test DB connection without closing the pool
pool.connect((err, client, release) => {
  if (err) {
    console.error('Database connection error:', err.stack);
  } else {
    console.log(' Connected to Neon PostgreSQL successfully!');
    release(); // Release the client back to the pool
  }
});

module.exports = pool;