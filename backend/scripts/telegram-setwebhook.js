#!/usr/bin/env node
// Set Telegram webhook to BACKEND_PUBLIC_URL/api/telegram/webhook
const axios = require('axios');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const token = process.env.TELEGRAM_BOT_TOKEN;
const base = (process.env.BACKEND_PUBLIC_URL || '').replace(/\/$/, '');
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in backend/.env');
  process.exit(1);
}
if (!base) {
  console.error('BACKEND_PUBLIC_URL is not set. Start your tunnel first or set it in backend/.env');
  process.exit(1);
}

async function main() {
  const url = `${base}/api/telegram/webhook`;
  try {
    const api = (m) => `https://api.telegram.org/bot${token}/${m}`;
    console.log('Setting webhook to:', url);
    const res = await axios.post(api('setWebhook'), { url });
    console.log('setWebhook:', res.data);

    const wh = await axios.get(api('getWebhookInfo'));
    console.log('getWebhookInfo:', wh.data);
  } catch (e) {
    const r = e.response;
    console.error('Error:', r?.status, r?.statusText, r?.data || e.message);
    process.exit(1);
  }
}

main();
