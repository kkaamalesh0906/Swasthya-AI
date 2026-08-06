const express = require('express');
const router = express.Router();
const { detectLanguage } = require('../services/translation');
const { queryDialogflow, queryHuggingFace, queryIntentService, querySpacyEntities } = require('../services/nluProviders');

// GET /api/nlp/analyze?text=...
router.get('/analyze', async (req, res) => {
  try {
    const text = (req.query.text || '').toString();
    if (!text) return res.status(400).json({ error: 'text is required' });
    const lang = detectLanguage(text);
    const [df, hf] = await Promise.all([
      queryDialogflow(text, 'web'),
      queryHuggingFace(text)
    ]);
    res.json({ lang, dialogflow: df, huggingface: hf });
  } catch (e) {
    res.status(500).json({ error: 'NLP analyze failed' });
  }
});

module.exports = router;
// POST /api/nlp/intent { text }
router.post('/intent', async (req, res) => {
  try {
    const text = (req.body?.text || '').toString();
    if (!text) return res.status(400).json({ error: 'text is required' });
    const out = await queryIntentService(text);
    if (!out) return res.status(503).json({ error: 'Intent service unavailable' });
    res.json(out);
  } catch (e) {
    res.status(500).json({ error: 'Intent analyze failed' });
  }
});

// POST /api/nlp/entities { text }
router.post('/entities', async (req, res) => {
  try {
    const text = (req.body?.text || '').toString();
    if (!text) return res.status(400).json({ error: 'text is required' });
    const out = await querySpacyEntities(text);
    if (!out) return res.status(503).json({ error: 'Entities service unavailable' });
    res.json(out);
  } catch (e) {
    res.status(500).json({ error: 'Entities analyze failed' });
  }
});
