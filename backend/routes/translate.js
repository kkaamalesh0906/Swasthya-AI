const express = require('express');
const router = express.Router();
const { translateText, detectLanguage } = require('../services/translation');

// GET /api/translate?text=&to=&from=
router.get('/', async (req, res) => {
  try {
    const { text = '', to = 'en', from } = req.query;
    if (!text) return res.status(400).json({ error: 'text is required' });
    const src = from || detectLanguage(text);
    const out = await translateText(text, src, to);
    res.json({ text, from: src, to, translated: out });
  } catch (e) {
    res.status(500).json({ error: 'Translation failed' });
  }
});

// GET /api/translate/detect?text=...
router.get('/detect', (req, res) => {
  const text = (req.query.text || '').toString();
  if (!text) return res.status(400).json({ error: 'text is required' });
  const lang = detectLanguage(text);
  res.json({ language: lang });
});

// POST /api/translate { text, from, to }
router.post('/', async (req, res) => {
  try {
    const { text = '', from = 'auto', to = 'hi' } = req.body || {};
    if (!text) return res.status(400).json({ error: 'text is required' });
    const src = from === 'auto' ? detectLanguage(text) : from;
    const translated = await translateText(text, src, to);
    res.json({ text: translated, from: src, to });
  } catch (e) {
    res.status(500).json({ error: 'Translation failed' });
  }
});

module.exports = router;
