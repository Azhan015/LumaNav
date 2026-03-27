// ============================================================
// LumaNav Backend — Node.js + Express + MongoDB
// File: server/src/index.js (entry point)
// Run: node src/index.js  or  npm start
// ============================================================

const express = require('express');
require('dotenv').config();
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Joi = require('joi');
const morgan = require('morgan');

// ─── ENV ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/lumanav';
const JWT_SECRET = process.env.JWT_SECRET || 'lumanav-dev-secret-change-in-prod';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// ─── MONGOOSE SCHEMAS & MODELS ───────────────────────────────

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  age: { type: Number, min: 8, max: 80, default: 22 },
  generation: { type: String, enum: ['gen_alpha', 'gen_z', 'millennial', 'boomer'], default: 'gen_z' },
  ipHash: { type: String },
  sessionCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  lastSeenAt: { type: Date, default: Date.now },
});

const preferencesSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  colorTheme: { type: String, default: 'adaptive' },
  particleCount: { type: String, default: 'medium' },
  animationSpeed: { type: Number, default: 1.0, min: 0.5, max: 2.0 },
  soundEnabled: { type: Boolean, default: true },
  soundVolume: { type: Number, default: 0.65, min: 0, max: 1 },
  soundProfile: { type: String, default: 'moderate' },
  motionReduced: { type: Boolean, default: false },
  highContrast: { type: Boolean, default: false },
  cursorSize: { type: String, default: 'medium' },
  magnetStrength: { type: Number, default: 1.0, min: 0, max: 2 },
  trailIntensity: { type: Number, default: 0.85, min: 0, max: 1 },
  updatedAt: { type: Date, default: Date.now },
  version: { type: Number, default: 1 },
});

const analyticsSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  sessionId: { type: String, required: true, unique: true },
  sessionDuration: Number,
  heatmapDelta: {
    version: Number,
    grid: Buffer,
  },
  interactions: {
    totalCursorMoves: { type: Number, default: 0 },
    navHovers: { type: Number, default: 0 },
    navClicks: { type: Number, default: 0 },
    settingsOpened: { type: Number, default: 0 },
    featuresUsed: [String],
    mostVisitedSection: String,
  },
  performance: {
    averageFps: Number,
    droppedFrames: Number,
    peakParticleCount: Number,
  },
  recordedAt: { type: Date, default: Date.now },
});

// Aggregate heatmap per user
const heatmapSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  grid: { type: Buffer }, // 40×40 = 1600 bytes Uint8Array
  totalSessions: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const Preferences = mongoose.model('Preferences', preferencesSchema);
const Analytics = mongoose.model('Analytics', analyticsSchema);
const Heatmap = mongoose.model('Heatmap', heatmapSchema);

// ─── HELPERS ─────────────────────────────────────────────────

function hashIp(ip) {
  return crypto.createHash('sha256').update(ip + 'lumanav-salt').digest('hex').substr(0, 16);
}

function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); }
  catch (e) { return null; }
}

// Auth middleware
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'MISSING_TOKEN' });
  }
  const payload = verifyToken(header.split(' ')[1]);
  if (!payload) return res.status(401).json({ success: false, error: 'INVALID_TOKEN' });
  req.userId = payload.userId;
  next();
}

// Merge heatmap grids (element-wise max with weighted average)
function mergeGrids(existing, incoming) {
  const merged = Buffer.alloc(1600);
  for (let i = 0; i < 1600; i++) {
    const a = existing ? existing[i] : 0;
    const b = incoming ? incoming[i] : 0;
    merged[i] = Math.min(255, Math.floor(a * 0.7 + b * 0.3 + Math.max(0, b - a) * 0.5));
  }
  return merged;
}

const prefsJoiSchema = Joi.object({
  colorTheme: Joi.string().valid('adaptive', 'electric_blue', 'mint', 'violet'),
  particleCount: Joi.string().valid('low', 'medium', 'high', 'ultra'),
  animationSpeed: Joi.number().min(0.5).max(2.0),
  soundEnabled: Joi.boolean(),
  soundVolume: Joi.number().min(0).max(1),
  soundProfile: Joi.string().valid('minimal', 'moderate', 'full'),
  motionReduced: Joi.boolean(),
  highContrast: Joi.boolean(),
  cursorSize: Joi.string().valid('small', 'medium', 'large'),
  magnetStrength: Joi.number().min(0).max(2),
  trailIntensity: Joi.number().min(0).max(1),
});

const analyticsJoiSchema = Joi.object({
  sessionId: Joi.string().required().max(128),
  sessionDuration: Joi.number().min(0).max(86400),
  heatmapDelta: Joi.object({
    version: Joi.number(),
    grid: Joi.string().base64()
  }),
  interactions: Joi.object({
    totalCursorMoves: Joi.number().min(0),
    navHovers: Joi.number().min(0),
    navClicks: Joi.number().min(0),
    settingsOpened: Joi.number().min(0),
    featuresUsed: Joi.array().items(Joi.string()),
    mostVisitedSection: Joi.string()
  }),
  performance: Joi.object({
    averageFps: Joi.number().min(0).max(300),
    droppedFrames: Joi.number().min(0),
    peakParticleCount: Joi.number().min(0)
  })
});

function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { allowUnknown: true, stripUnknown: true });
    if (error) return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: error.details[0].message });
    next();
  };
}

// ─── EXPRESS APP ─────────────────────────────────────────────
const app = express();
const path = require('path');
app.use(morgan('[:date[iso]] :method :url :status :response-time ms'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: [CLIENT_URL, /localhost/], credentials: true }));
app.use(express.json({ limit: '256kb' }));

// Serve the app (single file)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'lumanav_app.html'));
});

// Rate limiting
const globalLimiter = rateLimit({ windowMs: 60_000, max: 200, standardHeaders: true });
const analyticsLimiter = rateLimit({ windowMs: 60_000, max: 10, keyGenerator: req => req.body?.userId || req.ip });
const prefLimiter = rateLimit({ windowMs: 60_000, max: 60 });

app.use(globalLimiter);

// ─── HEALTH ──────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    version: '1.0.0',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.floor(process.uptime()),
  });
});

// ─── AUTH ────────────────────────────────────────────────────

// POST /api/auth/init — Get or create user + token
app.post('/api/auth/init', async (req, res) => {
  try {
    const { userId, age, generation } = req.body;
    if (!userId || typeof userId !== 'string' || userId.length > 64) {
      return res.status(400).json({ success: false, error: 'INVALID_USER_ID' });
    }
    const ipHash = hashIp(req.ip);

    let user = await User.findOne({ userId });
    if (!user) {
      user = await User.create({ userId, age: age || 22, generation: generation || 'gen_z', ipHash });
      await Preferences.create({ userId });
    } else {
      user.lastSeenAt = new Date();
      if (age) user.age = age;
      if (generation) user.generation = generation;
      await user.save();
    }

    const token = signToken(userId);
    res.status(200).json({ success: true, token, data: { userId: user.userId, generation: user.generation } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// POST /api/auth/refresh
app.post('/api/auth/refresh', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ success: false, error: 'MISSING_USER_ID' });
  const user = await User.findOne({ userId });
  if (!user) return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
  res.json({ success: true, token: signToken(userId) });
});

// ─── PREFERENCES ─────────────────────────────────────────────

// POST /api/preferences — Upsert
app.post('/api/preferences', prefLimiter, auth, validate(prefsJoiSchema), async (req, res) => {
  try {
    const { preferences } = req.body;
    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({ success: false, error: 'INVALID_BODY' });
    }

    const allowed = [
      'colorTheme', 'particleCount', 'animationSpeed', 'soundEnabled', 'soundVolume',
      'soundProfile', 'motionReduced', 'highContrast', 'cursorSize', 'magnetStrength', 'trailIntensity'
    ];
    const clean = {};
    for (const key of allowed) {
      if (preferences[key] !== undefined) clean[key] = preferences[key];
    }
    clean.updatedAt = new Date();

    const doc = await Preferences.findOneAndUpdate(
      { userId: req.userId },
      { $set: clean, $inc: { version: 1 } },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// GET /api/preferences/:userId
app.get('/api/preferences/:userId', prefLimiter, auth, async (req, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return res.status(403).json({ success: false, error: 'FORBIDDEN' });
    }
    const prefs = await Preferences.findOne({ userId: req.params.userId });
    const user = await User.findOne({ userId: req.params.userId });
    if (!prefs) return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
    res.json({ success: true, data: { ...prefs.toObject(), age: user?.age, generation: user?.generation } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// PUT /api/preferences/:userId — Partial update
app.put('/api/preferences/:userId', prefLimiter, auth, validate(prefsJoiSchema), async (req, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return res.status(403).json({ success: false, error: 'FORBIDDEN' });
    }
    const { preferences } = req.body;
    if (!preferences) return res.status(400).json({ success: false, error: 'INVALID_BODY' });

    const allowed = ['colorTheme', 'particleCount', 'animationSpeed', 'soundEnabled', 'soundVolume',
      'soundProfile', 'motionReduced', 'highContrast', 'cursorSize', 'magnetStrength', 'trailIntensity'];
    const clean = { updatedAt: new Date() };
    for (const key of allowed) {
      if (preferences[key] !== undefined) clean[key] = preferences[key];
    }

    const doc = await Preferences.findOneAndUpdate(
      { userId: req.params.userId },
      { $set: clean, $inc: { version: 1 } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// ─── ANALYTICS ───────────────────────────────────────────────

// POST /api/analytics/session
app.post('/api/analytics/session', analyticsLimiter, auth, validate(analyticsJoiSchema), async (req, res) => {
  try {
    const { sessionId, sessionDuration, heatmapDelta, interactions, performance } = req.body;
    if (!sessionId) return res.status(400).json({ success: false, error: 'MISSING_SESSION_ID' });

    // Save session record
    const analytics = await Analytics.create({
      userId: req.userId, sessionId, sessionDuration,
      heatmapDelta: heatmapDelta ? {
        version: heatmapDelta.version,
        grid: heatmapDelta.grid ? Buffer.from(heatmapDelta.grid, 'base64') : undefined,
      } : undefined,
      interactions, performance,
    });

    // Update user session count
    await User.updateOne({ userId: req.userId }, { $inc: { sessionCount: 1 }, lastSeenAt: new Date() });

    // Merge heatmap
    if (heatmapDelta?.grid) {
      const incoming = Buffer.from(heatmapDelta.grid, 'base64');
      const existing = await Heatmap.findOne({ userId: req.userId });
      const merged = mergeGrids(existing?.grid, incoming);
      await Heatmap.findOneAndUpdate(
        { userId: req.userId },
        { $set: { grid: merged, updatedAt: new Date() }, $inc: { totalSessions: 1 } },
        { upsert: true }
      );
    }

    res.status(201).json({ success: true, data: { analyticsId: analytics._id, processed: true } });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ success: false, error: 'DUPLICATE_SESSION' });
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// GET /api/analytics/heatmap/:userId
app.get('/api/analytics/heatmap/:userId', auth, async (req, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return res.status(403).json({ success: false, error: 'FORBIDDEN' });
    }
    const hm = await Heatmap.findOne({ userId: req.params.userId });
    if (!hm) return res.status(404).json({ success: false, error: 'NOT_FOUND' });
    res.json({
      success: true,
      data: {
        userId: req.params.userId,
        heatmapGrid: hm.grid ? hm.grid.toString('base64') : null,
        totalSessions: hm.totalSessions,
        lastUpdated: hm.updatedAt,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// GET /api/analytics/summary/:userId
app.get('/api/analytics/summary/:userId', auth, async (req, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return res.status(403).json({ success: false, error: 'FORBIDDEN' });
    }
    const sessions = await Analytics.find({ userId: req.params.userId }).sort({ recordedAt: -1 }).limit(50);
    if (!sessions.length) return res.status(404).json({ success: false, error: 'NOT_FOUND' });

    const total = sessions.length;
    const totalTime = sessions.reduce((a, s) => a + (s.sessionDuration || 0), 0);
    const featureFreq = {};
    sessions.forEach(s => (s.interactions?.featuresUsed || []).forEach(f => { featureFreq[f] = (featureFreq[f] || 0) + 1; }));
    const topFeatures = Object.entries(featureFreq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
    const avgFps = sessions.reduce((a, s) => a + (s.performance?.averageFps || 60), 0) / total;

    const user = await User.findOne({ userId: req.params.userId });
    const cohortSessions = await Analytics.aggregate([
      { $lookup: { from: 'users', localField: 'userId', foreignField: 'userId', as: 'user' } },
      { $match: { 'user.generation': user?.generation } },
      { $group: { _id: null, avgFps: { $avg: '$performance.averageFps' } } }
    ]);
    const cohortAvgFps = cohortSessions[0]?.avgFps || 57.0;

    res.json({
      success: true,
      data: {
        userId: req.params.userId,
        totalSessions: total,
        totalInteractionTime: totalTime,
        topFeatures,
        averageFps: Math.round(avgFps * 10) / 10,
        generationComparison: { userAvgFps: Math.round(avgFps * 10) / 10, cohortAvgFps: Math.round(cohortAvgFps * 10) / 10 }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
  }
});

// ─── ERROR HANDLER ───────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[LumaNav Error]', err);
  res.status(500).json({ success: false, error: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' });
});

app.use((req, res) => res.status(404).json({ success: false, error: 'NOT_FOUND' }));

// ─── DB + START ───────────────────────────────────────────────
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✦ MongoDB connected:', MONGO_URI);
    app.listen(PORT, () => console.log(`✦ LumaNav API running on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('✗ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;


