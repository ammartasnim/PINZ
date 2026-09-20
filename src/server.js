const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const pool = require('./config/db');
const http = require('http');
const { initSocket } = require('./config/socket');
const cookieParser = require('cookie-parser');

const pinRoutes = require('./routes/pinRoutes');
const pinPackRoutes = require('./routes/pinPackRoutes');
const pinTagRoutes = require('./routes/pinTagRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationPreferenceRoutes = require('./routes/notificationPreferenceRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const pinLikeRoutes = require('./routes/pinLikeRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const { commentRoutes, nestedCommentRoutes } = require('./routes/commentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const contactEntryRoutes = require('./routes/contactEntryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { ensureStorageBuckets } = require('./utils/uploadToSupabase');

dotenv.config();

const app = express();
const server = http.createServer(app);
initSocket(server);


// Middleware configuration
const corsOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin: corsOrigins,
  credentials: true,
}));
app.use(express.json()); // Allows parsing incoming JSON payloads
app.use(cookieParser(process.env.COOKIE_SECRET));

app.use('/api/pins', pinRoutes);
app.use('/api/packs', pinPackRoutes);
app.use('/api/tags', pinTagRoutes);
app.use('/api/users', userRoutes);
app.use('/api/preferences', notificationPreferenceRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/likes', pinLikeRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/pins/:pinId/comments', nestedCommentRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactEntryRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Local disk uploads are retired in production (everything lives in Supabase
// Storage now). Keep the mount only for local dev files (e.g. seed script).
if (process.env.NODE_ENV !== 'production') {
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
}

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

const PORT = process.env.PORT || 5000;

// Provision the Storage buckets (idempotent) before accepting traffic so upload
// routes can't silently fail later.
ensureStorageBuckets()
  .then(() => server.listen(PORT, () => {
    console.log(`🚀 Server running dynamically on port ${PORT}`);
  }))
  .catch((error) => {
    console.error('Fatal: could not provision Supabase Storage buckets.', error.message);
    process.exit(1);
  });