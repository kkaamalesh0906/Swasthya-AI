const express = require('express');
const router = express.Router();
const twilio = require('twilio');

function getTwilioClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) return null;
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

// GET /api/emergency?lat=&lon=
router.get('/', (req, res) => {
  const { lat, lon } = req.query;
  const hospitalsMap = lat && lon
    ? `https://www.google.com/maps/search/?api=1&query=hospital&center=${lat},${lon}`
    : 'https://www.google.com/maps/search/?api=1&query=hospital';
  res.json({
    numbers: {
      ambulance: '108',
      healthHelpline: '104',
      womenHelpline: '1091'
    },
    hospitalsMap
  });
});

// POST /api/emergency/notify { toNumbers:[], message }
router.post('/notify', async (req, res) => {
  try {
    const { toNumbers = [], message = 'Emergency! Please reach me.' } = req.body || {};
    if (!Array.isArray(toNumbers) || !toNumbers.length) {
      return res.status(400).json({ error: 'toNumbers array is required' });
    }
    const client = getTwilioClient();
    if (!client) return res.json({ success: false, reason: 'Twilio not configured' });
    const results = await Promise.allSettled(toNumbers.map(to => client.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
      body: message
    })));
    res.json({ success: true, results });
  } catch (e) {
    res.status(500).json({ error: 'Failed to send emergency notifications' });
  }
});

module.exports = router;
