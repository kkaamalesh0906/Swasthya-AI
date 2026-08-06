const express = require('express');
const axios = require('axios');
const router = express.Router();

// GET /api/outbreaks/live?state=&district=
router.get('/', async (req, res) => {
  try {
    const { state, district } = req.query;
    const items = [];
    // Placeholder connectors (MoHFW/ICMR/WHO). Real endpoints require credentials/keys.
    // Here we demonstrate structure with optional environment variables.
    const sources = [];
    if (process.env.MOHFW_API_URL) sources.push({ name: 'MoHFW', url: process.env.MOHFW_API_URL });
    if (process.env.ICMR_API_URL) sources.push({ name: 'ICMR', url: process.env.ICMR_API_URL });
    if (process.env.WHO_API_URL) sources.push({ name: 'WHO', url: process.env.WHO_API_URL });

    for (const s of sources) {
      try {
        const r = await axios.get(s.url, { timeout: 5000 });
        const data = Array.isArray(r.data) ? r.data : (r.data?.items || []);
        for (const it of data) {
          // Normalize fields best-effort
          const rec = {
            source: s.name,
            disease: it.disease || it.Disease || it.name || 'Unknown',
            state: it.state || it.State || '',
            district: it.district || it.District || '',
            date: it.date || it.Date || it.reported_at || '',
            summary: it.summary || it.description || ''
          };
          if (!state || (rec.state || '').toLowerCase() === state.toLowerCase()) {
            if (!district || (rec.district || '').toLowerCase() === district.toLowerCase()) {
              items.push(rec);
            }
          }
        }
      } catch (_) {}
    }

    res.json({ count: items.length, items });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load live outbreaks' });
  }
});

module.exports = router;
