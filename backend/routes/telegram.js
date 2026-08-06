const express = require('express');
const axios = require('axios');
const router = express.Router();
const { getChatResponse } = require('../services/aiService');

// Telegram webhook
router.post('/webhook', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (message && message.text) {
      const chatId = message.chat.id;
      const userMessage = message.text;
      const userId = `telegram_${message.from.id}`;
      
      console.log(`Telegram message from ${userId}: ${userMessage}`);
      
      // Get AI response
      const aiResponse = await getChatResponse(userMessage, userId, 'hi');
      
      // Send response
      if (!process.env.TELEGRAM_BOT_TOKEN) {
        console.warn('Telegram bot token not configured. Skipping send.');
      } else {
        try {
          await axios.post(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            chat_id: chatId,
            text: aiResponse.response
          });
        } catch (e) {
          console.error('Telegram send error:', e?.response?.data || e.message);
        }
      }
    }
    
    res.sendStatus(200);
  } catch (error) {
    console.error('Telegram webhook error:', error);
    res.sendStatus(500);
  }
});

module.exports = router;