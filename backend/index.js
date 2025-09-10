// backend/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');

const User = require('./models/User'); // new model

const app = express();
app.use(cors());
app.use(express.json());

/* ---------- Connect to MongoDB ---------- */
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/orbitup';
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected'))
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

app.use('/api/auth', authRoutes);
app.listen(5000, () => console.log('Server running on port 5000'));

/* ---------- Helpers ---------- */
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_replace_in_prod';
function signToken(user) {
  // use string id
  const id = user.id || (user._id && user._id.toString());
  return jwt.sign({ id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '12h' });
}

// auth middleware
function authenticateToken(req, res, next) {
  const auth = req.headers['authorization'];
  if (!auth) return res.status(401).json({ error: 'No token provided' });
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'Malformed token' });

  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // contains id, role, email
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/* ---------- Auth routes (now using MongoDB) ---------- */

/**
 * POST /api/auth/signup
 * body: { name, email, password, role }
 */
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'name, email, password and role are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role
    });

    const token = signToken(newUser);
    const userSafe = { id: newUser._id.toString(), name: newUser.name, email: newUser.email, role: newUser.role };
    return res.status(201).json({ token, user: userSafe });
  } catch (err) {
    console.error('Signup error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/auth/login
 * body: { email, password }
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user);
    const userSafe = { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
    return res.json({ token, user: userSafe });
  } catch (err) {
    console.error('Login error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/me
 * Header: Authorization: Bearer <token>
 * returns logged in user's details (safe fields)
 */
app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ id: user._id.toString(), name: user.name, email: user.email, role: user.role });
  } catch (err) {
    console.error('GET /api/me error', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/* ---------- Events routes (unchanged) ---------- */

// In-memory events (left as-is)
let events = [
  { id: Date.now(), title: 'Campus Hack 2025', date: '2025-05-15', organiser: 'Tech Club', category: 'hackathon', description: '24h campus hackathon.' },
  { id: Date.now() + 1, title: 'Biz Case Competition', date: '2025-06-01', organiser: 'Entrepreneurship Cell', category: 'competition', description: 'Solve business problems.' }
];

// GET all events
app.get('/api/events', (req, res) => {
  const sorted = events.slice().sort((a,b) => new Date(a.date) - new Date(b.date));
  res.json(sorted);
});

// POST create event (we'll restrict by role later if you want)
app.post('/api/events', (req, res) => {
  const { title, date, organiser, category, description } = req.body;
  if (!title || !date) return res.status(400).json({ error: 'title & date required' });
  const newEvent = { id: Date.now(), title, date, organiser, category, description };
  events.push(newEvent);
  res.status(201).json(newEvent);
});

// DELETE an event by ID
app.delete('/api/events/:id', (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });

  const before = events.length;
  events = events.filter(e => e.id !== id);

  if (events.length === before) {
    return res.status(404).json({ error: 'Event not found' });
  }

  return res.json({ message: 'Event deleted', id });
});

// health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on ${PORT}`));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send({ message: err.message });
});
