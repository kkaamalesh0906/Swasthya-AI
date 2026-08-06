#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const base = process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`;

function join(base, path) {
  if (!base) return path;
  return base.replace(/\/$/, '') + path;
}

const rows = [
  ['WhatsApp (Meta Cloud API)', '/api/whatsapp/webhook'],
  ['WhatsApp (Twilio Sandbox -> use SMS webhook)', '/api/sms/webhook'],
  ['SMS', '/api/sms/webhook'],
  ['Voice', '/api/voice/webhook'],
  ['Telegram', '/api/telegram/webhook']
];

console.log('Base:', base);
console.log('Webhook endpoints:');
for (const [name, p] of rows) {
  console.log(`- ${name}: ${join(base, p)}`);
}
