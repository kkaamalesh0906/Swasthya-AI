const express = require('express');
const router = express.Router();
const { createReminder, listReminders } = require('../services/reminderService');

// POST /api/reminders { to, channel: 'sms'|'whatsapp', message, when }
router.post('/', async (req, res) => {
  try {
    const { to, channel = 'sms', message, when } = req.body || {};
    if (!to || !message || !when) return res.status(400).json({ error: 'to, message, when are required' });
    const item = await createReminder({ to, channel, message, when });
    res.json({ success: true, reminder: item });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create reminder' });
  }
});

// GET /api/reminders
router.get('/', async (_req, res) => {
  try {
    const items = await listReminders();
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'Failed to list reminders' });
  }
});

module.exports = router;
