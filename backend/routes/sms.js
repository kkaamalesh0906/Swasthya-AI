const express = require('express');
const twilio = require('twilio');
const router = express.Router();
const { getChatResponse } = require('../services/aiService');

function getTwilioClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    console.warn('Twilio credentials are not configured. Messaging send will be skipped.');
    return null;
  }
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

function toWhatsAppAddr(num) {
  if (!num) return num;
  const s = String(num);
  return s.startsWith('whatsapp:') ? s : `whatsapp:${s}`;
}

// SMS webhook
router.post('/webhook', async (req, res) => {
  try {
    const { From, Body, WaId } = req.body;
    const isWhatsApp = (From || '').toLowerCase().startsWith('whatsapp:') || !!WaId;
    const fromUser = isWhatsApp ? (From || `whatsapp:${WaId}`) : From;
    const userId = `${isWhatsApp ? 'wa' : 'sms'}_${(WaId || From || '').replace('whatsapp:', '')}`;

    console.log(`${isWhatsApp ? 'WhatsApp' : 'SMS'} inbound from ${fromUser}: ${Body}`);

    // Get AI response
    const aiResponse = await getChatResponse(Body, userId, 'hi');

    // Send response via appropriate channel
    await sendTwilioMessage(fromUser, aiResponse.response, isWhatsApp ? 'whatsapp' : 'sms');

    res.sendStatus(200);
  } catch (error) {
    console.error('SMS/WhatsApp webhook error:', error);
    res.sendStatus(500);
  }
});

// Send SMS
async function sendTwilioMessage(inboundFrom, message, channel = 'sms') {
  try {
    const client = getTwilioClient();
    if (!client) return;

    if (channel === 'whatsapp') {
      const waFromConfigured = process.env.TWILIO_WHATSAPP_NUMBER || process.env.TWILIO_WHATSAPP_FROM;
      if (!waFromConfigured) {
        console.warn('TWILIO_WHATSAPP_NUMBER not set. Skipping WhatsApp reply.');
        return;
      }
      const from = toWhatsAppAddr(waFromConfigured);
      const to = (inboundFrom || '').startsWith('whatsapp:') ? inboundFrom : toWhatsAppAddr(inboundFrom);
      const body = String(message).slice(0, 1000); // keep WhatsApp reply reasonable
      await client.messages.create({ from, to, body });
      console.log(`WhatsApp message sent to ${to}`);
    } else {
      const from = process.env.TWILIO_PHONE_NUMBER;
      if (!from) {
        console.warn('TWILIO_PHONE_NUMBER not set. Skipping SMS reply.');
        return;
      }
      const to = inboundFrom;
      const body = String(message).slice(0, 160); // SMS segment
      await client.messages.create({ from, to, body });
      console.log(`SMS sent to ${to}`);
    }
  } catch (error) {
    console.error('Error sending Twilio message:', error);
  }
}

// Health alert broadcast
router.post('/alert', async (req, res) => {
  try {
    const { message, phoneNumbers, channel = 'sms' } = req.body;
    const promises = phoneNumbers.map(number => sendTwilioMessage(number, message, channel));
    await Promise.all(promises);
    
    res.json({ success: true, sent: phoneNumbers.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send alerts' });
  }
});

module.exports = router;