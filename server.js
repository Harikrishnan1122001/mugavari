require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Admin = require('./models/Admin');

const app = express();

// Allow any localhost port (dev), the live frontend, and origins listed in CLIENT_URL (comma separated)
const allowed = [
  'https://mugavari-front-indol.vercel.app',
  ...(process.env.CLIENT_URL || '').split(','),
]
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
      if (allowed.includes(origin)) return cb(null, true);
      cb(new Error(`CORS blocked for origin ${origin}`));
    },
  })
);
app.use(express.json({ limit: '2mb' }));

// ---- MongoDB connection, cached across serverless invocations ----
let cached = global._mongo;
if (!cached) cached = global._mongo = { conn: null, promise: null, seeded: false };

async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGO_URI, { bufferCommands: false });
  }
  cached.conn = await cached.promise;

  if (!cached.seeded && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.toLowerCase();
    if (!(await Admin.findOne({ email }))) {
      await Admin.create({ email, password: process.env.ADMIN_PASSWORD });
      console.log(`Default admin created: ${email}`);
    }
    cached.seeded = true;
  }
  return cached.conn;
}

// Make sure DB is connected before every API request
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    cached.promise = null;
    console.error('MongoDB connection error:', err.message);
    res.status(500).json({ message: 'Database connection failed' });
  }
});

app.get('/', (req, res) => res.json({ ok: true, service: 'Your Realty API' }));
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/leads', require('./routes/leads'));
app.use('/api/upload', require('./routes/upload'));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Server error' });
});

// Local development: start the server. On Vercel the exported app is used instead.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;