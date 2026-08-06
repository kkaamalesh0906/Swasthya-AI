const express = require('express');
const router = express.Router();
const { getOutbreaks, getVaccinationSchedule, getHealthFaq } = require('../services/dataLoader');

// GET /api/outbreaks?state=Odisha&district=Khurda
router.get('/', async (req, res) => {
  try {
    const { state, district } = req.query;
    let data = await getOutbreaks();
    if (state) data = data.filter(r => (r.state || r.State || '').toLowerCase() === state.toLowerCase());
    if (district) data = data.filter(r => (r.district || r.District || '').toLowerCase() === district.toLowerCase());

    res.json({ count: data.length, items: data });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load outbreaks' });
  }
});

// GET /api/outbreaks/stats - simple counts by disease
router.get('/stats', async (_req, res) => {
  try {
    const data = await getOutbreaks();
    const byDisease = {};
    data.forEach(r => {
      const key = (r.disease || r.Disease || 'Unknown').toLowerCase();
      byDisease[key] = (byDisease[key] || 0) + 1;
    });
    res.json({ diseases: byDisease });
  } catch (e) {
    res.status(500).json({ error: 'Failed to compute stats' });
  }
});

// GET /api/outbreaks/vaccination - serve vaccination schedule
router.get('/vaccination', async (_req, res) => {
  try {
    const items = await getVaccinationSchedule();
    res.json({ count: items.length, items });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load vaccination schedule' });
  }
});

// GET /api/outbreaks/faq - serve health FAQs
router.get('/faq', async (_req, res) => {
  try {
    const items = await getHealthFaq();
    res.json({ count: items.length, items });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load FAQs' });
  }
});

module.exports = router;
