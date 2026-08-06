const express = require('express');
const router = express.Router();
const { sendEmail } = require('../services/email');
const { getChatResponse } = require('../services/aiService');

// Simple health
router.get('/ping', (req, res) => res.json({ ok: true }));

// Inbound email webhook (provider-agnostic JSON shape expected)
// Body example: { from: "user@example.com", subject: "Hi", text: "symptoms..." }
router.post('/inbound', async (req, res) => {
  try {
    const { from, subject, text, html } = req.body || {};
    if (!from) return res.status(400).json({ error: 'missing from' });
    const contentRaw = text || (html && html.replace(/<[^>]+>/g, ' ')) || subject;
    if (!contentRaw) return res.status(400).json({ error: 'missing content' });

    const userId = `email_${from}`;
    const content = contentRaw.trim();
    console.log('HTTP email inbound from', from, 'subject:', subject);
    const ai = await getChatResponse(content, userId, 'hi');

    // Send an email reply
    const to = from;
    const replySubject = `Re: ${subject || 'Your health query'}`;
    const replyText = ai?.response || 'Thanks for your message.';
    const r = await sendEmail({ to, subject: replySubject, text: replyText });
    res.json({ ok: true, messageId: r.messageId });
  } catch (e) {
    console.error('email inbound error:', e);
    res.status(500).json({ error: 'inbound-failed' });
  }
});

// Send test email
router.post('/send', async (req, res) => {
  try {
    const { to, subject, text, html } = req.body || {};
    if (!to) return res.status(400).json({ error: 'missing to' });
    const r = await sendEmail({ to, subject: subject || 'Swasthya AI', text: text || 'Hello from Swasthya AI', html });
    res.json(r);
  } catch (e) {
    console.error('email send error:', e);
    res.status(500).json({ error: 'send-failed' });
  }
});

module.exports = router;
