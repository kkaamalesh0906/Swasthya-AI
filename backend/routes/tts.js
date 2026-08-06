const express = require('express');
const router = express.Router();
const qs = require('querystring');

// GET /api/tts?text=...&lang=hi
router.get('/', (req, res) => {
  const text = (req.query.text || '').toString().slice(0, 200);
  const lang = (req.query.lang || 'en').toString();
  if (!text) return res.status(400).json({ error: 'text is required' });

  // Use public Google TTS endpoint for quick demo playback
  const params = qs.stringify({
    ie: 'UTF-8',
    q: text,
    tl: lang,
    client: 'tw-ob'
  });
  const url = `https://translate.google.com/translate_tts?${params}`;
  res.json({ url });
});

module.exports = router;
