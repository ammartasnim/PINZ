const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const pool = require('./config/db');

const pinRoutes = require('./routes/pinRoutes');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware configuration
app.use(cors());
app.use(express.json()); // Allows parsing incoming JSON payloads

app.use('/api/pins', pinRoutes);

// Base Sanity Check Route
app.get('/api/health', async (req, res) => {
  try {
    // Run a fast, lightweight internal database test query
    const dbTest = await pool.query('SELECT NOW()');
    res.status(200).json({
      status: 'success',
      message: 'Backend server is fully operational',
      dbTimestamp: dbTest.rows[0].now
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server actively listening on port ${PORT}`);
});