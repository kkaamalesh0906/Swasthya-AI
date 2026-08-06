const express = require('express');
const cors = require('cors');
const path = require('path');
// Load env from backend/.env explicitly to avoid CWD issues
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
// Support application/x-www-form-urlencoded (needed for Twilio webhooks)
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/telegram', require('./routes/telegram'));
app.use('/api/sms', require('./routes/sms'));
app.use('/api/whatsapp', require('./routes/whatsapp'));
app.use('/api/reports', require('./routes/reports'));
// Voice call webhooks (Twilio-compatible)
app.use('/api/voice', require('./routes/voice'));
// New routes: outbreaks (CSV-backed), TTS (audio URL), emergency
// Optional routes: mount only if files are present
try { app.use('/api/outbreaks', require('./routes/outbreaks')); } catch (e) { console.warn('Outbreaks API disabled:', e?.message || e); }
try { app.use('/api/tts', require('./routes/tts')); } catch (e) { console.warn('TTS API disabled:', e?.message || e); }
try { app.use('/api/emergency', require('./routes/emergency')); } catch (e) { console.warn('Emergency API disabled:', e?.message || e); }
try { app.use('/api/nlp', require('./routes/nlp')); } catch (e) { console.warn('NLP API disabled:', e?.message || e); }
try { app.use('/api/outbreaks/live', require('./routes/outbreaks_live')); } catch (e) { console.warn('Live Outbreaks API disabled:', e?.message || e); }
try { app.use('/api/email', require('./routes/email')); } catch (e) { console.warn('Email API disabled:', e?.message || e); }
// Optional routes if files exist
try { app.use('/api/facilities', require('./routes/facilities')); } catch {}
try { app.use('/api/translate', require('./routes/translate')); } catch {}

// Reminders and History (require Firebase). Mount only if env is configured.
try {
  if (process.env.FIREBASE_DATABASE_URL) {
    app.use('/api/reminders', require('./routes/reminders'));
    app.use('/api/history', require('./routes/history'));
  } else {
    console.warn('FIREBASE_DATABASE_URL not set. /api/reminders and /api/history disabled.');
  }
} catch (e) {
  console.warn('Firebase-dependent APIs disabled:', e?.message || e);
}

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Lightweight metrics for dashboards
app.get('/metrics', async (req, res) => {
  const startedAt = process.uptime();
  const mem = process.memoryUsage();
  const features = {
    remindersEnabled: !!process.env.FIREBASE_DATABASE_URL,
    historyEnabled: !!process.env.FIREBASE_DATABASE_URL,
    whatsappEnabled: !!(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)
  };
  let rasa = { ok: false };
  const nluStatus = {
    dialogflow: !!process.env.DIALOGFLOW_PROJECT_ID,
    huggingface: !!(process.env.HUGGINGFACE_API_TOKEN && process.env.HUGGINGFACE_MODEL),
    intentService: !!process.env.INTENT_SERVICE_URL,
    spacyService: !!process.env.SPACY_SERVICE_URL
  };
  let reminderStats = null;
  try {
    const axios = require('axios');
    const RASA_URL = process.env.RASA_URL || 'http://localhost:5005';
    const r = await axios.get(`${RASA_URL}`, { timeout: 2000 });
    rasa = { ok: true, status: r.status };
  } catch (e) {
    rasa = { ok: false, error: e.message };
  }
  try {
    if (features.remindersEnabled) {
      const db = require('./services/firebase');
      if (db) {
        const snap = await Promise.race([
          db.ref('reminders').once('value'),
          new Promise((resolve) => setTimeout(() => resolve(null), 3000))
        ]);
        if (!snap) {
          throw new Error('Reminder stats timed out');
        }
      const val = snap.val() || {};
      const arr = Object.values(val);
      const counts = arr.reduce((acc, x) => {
        acc.total++;
        const s = (x.status || 'scheduled').toLowerCase();
        acc[s] = (acc[s] || 0) + 1;
        return acc;
      }, { total: 0 });
      reminderStats = counts;
      }
    }
  } catch {}
  res.json({
    uptimeSeconds: Math.round(startedAt),
    memory: {
      rss: mem.rss,
      heapTotal: mem.heapTotal,
      heapUsed: mem.heapUsed,
      external: mem.external
    },
    features,
    rasa,
    nlu: nluStatus,
    reminders: reminderStats
  });
});

// Debug endpoint: manually process recent emails (optional filters)
app.post('/api/email/process-recent', async (req, res) => {
  try {
    const { processRecent } = require('./services/emailPoller');
    const { limit, fromContains, subjectContains, includeSeen } = req.body || {};
    const r = await processRecent({ limit: limit || 5, fromContains, subjectContains, includeSeen: !!includeSeen });
    res.json(r);
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message || String(e) });
  }
});

// Quick Rasa connectivity probe
app.get('/rasa/health', async (req, res) => {
  try {
    const axios = require('axios');
    const RASA_URL = process.env.RASA_URL || 'http://localhost:5005';
    const r = await axios.get(`${RASA_URL}`);
    res.json({ ok: true, status: r.status });
  } catch (e) {
    res.status(503).json({ ok: false, error: e.message });
  }
});

// Rasa ping: send a small message to REST channel and verify text is returned
app.get('/api/rasa/ping', async (req, res) => {
  try {
    const axios = require('axios');
    const RASA_URL = process.env.RASA_URL || 'http://localhost:5005';
    const payload = { sender: 'ping', message: 'hello' };
    const r = await axios.post(`${RASA_URL}/webhooks/rest/webhook`, payload, { timeout: 5000 });
    const text = Array.isArray(r.data) && r.data[0]?.text ? r.data[0].text : null;
    res.json({ ok: !!text, response: text, raw: r.data });
  } catch (e) {
    res.status(503).json({ ok: false, error: e.message });
  }
});

app.get('/', (req, res) => {
  res.json({ 
    message: 'HealthBot API is running!',
    endpoints: {
      auth: '/api/auth/login, /api/auth/register',
      chat: '/api/chat',
      alerts: '/api/alerts',
      users: '/api/users'
    }
  });
});

app.listen(PORT, () => {
  console.log(`✅ HealthBot API running on http://localhost:${PORT}`);
  console.log(`✅ Demo Login: user@demo.com / demo123`);
  console.log(`✅ Demo Admin: kkaamalesh09022006@gmail.com / admin123`);
});

// Start background reminder scheduler (runs every minute)
try {
  if (process.env.FIREBASE_DATABASE_URL) {
    const { startScheduler } = require('./services/reminderService');
    startScheduler();
    console.log('⏰ Reminder scheduler started');
  }
} catch (e) {
  console.warn('Reminder scheduler not started:', e?.message || e);
}

// Start inbound email poller if IMAP is configured
try {
  if (process.env.IMAP_HOST && process.env.IMAP_USER && process.env.IMAP_PASS) {
    const { startEmailPoller } = require('./services/emailPoller');
    startEmailPoller();
  } else {
    console.warn('IMAP not configured. Inbound email replies disabled.');
  }
} catch (e) {
  console.warn('Email poller not started:', e?.message || e);
}