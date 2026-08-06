const express = require('express');
const router = express.Router();
let db;
try {
  db = require('../services/firebase');
} catch (e) {
  db = null;
}

// GET /api/history/:userId - list events newest first
router.get('/:userId', async (req, res) => {
  if (!db) return res.json([]);
  try {
    const { userId } = req.params;
    const snap = await db.ref(`history/${userId}`).once('value');
    const val = snap.val() || {};
    const items = Object.entries(val).map(([id, data]) => ({ id, ...data }))
      .sort((a,b)=> new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// POST /api/history/:userId { title, description, date }
router.post('/:userId', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not configured' });
  try {
    const { userId } = req.params;
    const { title, description, date } = req.body || {};
    if (!title) return res.status(400).json({ error: 'title required' });
    const ref = db.ref(`history/${userId}`).push();
    const item = { title, description: description || '', date: date || new Date().toISOString(), createdAt: new Date().toISOString() };
    await ref.set(item);
    res.json({ id: ref.key, ...item });
  } catch (e) {
    res.status(500).json({ error: 'Failed to add history item' });
  }
});

module.exports = router;
