#!/usr/bin/env node
// Verify Telegram bot token, print bot info, show webhook status, and delete webhook to enable polling
const axios = require('axios');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in backend/.env');
  process.exit(1);
}

async function main() {
  try {
    const api = (m) => `https://api.telegram.org/bot${token}/${m}`;
    const me = await axios.get(api('getMe'));
    console.log('getMe:', me.data);

    const wh = await axios.get(api('getWebhookInfo'));
    console.log('getWebhookInfo:', wh.data);

    const url = wh.data?.result?.url || '';
    if (url) {
      console.log('Webhook is set to:', url);
      console.log('Deleting webhook to allow polling...');
      const del = await axios.get(api('deleteWebhook'));
      console.log('deleteWebhook:', del.data);
    } else {
      console.log('No webhook set. Polling should work.');
    }
  } catch (e) {
    const r = e.response;
    console.error('Error:', r?.status, r?.statusText, r?.data || e.message);
    process.exit(1);
  }
}

main();
