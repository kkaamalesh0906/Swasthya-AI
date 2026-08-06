// Simple smoke tests for key APIs: translate, tts, voice, sms webhook, whatsapp webhook
const axios = require('axios');
const qs = require('querystring');

const BASE = process.env.API_BASE || 'http://localhost:5000';

async function testTranslate() {
  const r1 = await axios.get(`${BASE}/api/translate`, { params: { text: 'Namaste', to: 'hi' } });
  const r2 = await axios.get(`${BASE}/api/translate/detect`, { params: { text: 'नमस्ते' } });
  const r3 = await axios.post(`${BASE}/api/translate`, { text: 'Hello doctor', from: 'en', to: 'hi' });
  return { get: r1.data, detect: r2.data, post: r3.data };
}

async function testTTS() {
  const r = await axios.get(`${BASE}/api/tts`, { params: { text: 'Hello, how are you?', lang: 'en' } });
  const url = r.data?.url;
  let headOk = false;
  try {
    const h = await axios.head(url);
    headOk = h.status >= 200 && h.status < 400;
  } catch (_) {}
  return { url, headOk };
}

async function testVoicePing() {
  const r = await axios.get(`${BASE}/api/voice/ping`);
  return { text: r.data };
}

async function testSmsWebhook() {
  // Simulate Twilio webhook (form-encoded)
  const body = qs.stringify({ From: '+19998887777', Body: 'hello doctor' });
  const r = await axios.post(`${BASE}/api/sms/webhook`, body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return { status: r.status };
}

async function testTwilioWhatsappWebhook() {
  // Simulate Twilio WhatsApp inbound (handled in same SMS route)
  const body = qs.stringify({ From: 'whatsapp:+14155238886', Body: 'hi via twilio whatsapp' });
  const r = await axios.post(`${BASE}/api/sms/webhook`, body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return { status: r.status };
}

async function testWhatsappWebhook() {
  // Simulate Meta webhook structure
  const payload = {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WHATSAPP_ACCOUNT_ID',
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              contacts: [{ wa_id: '1234567890' }],
              messages: [
                {
                  from: '1234567890',
                  id: 'wamid.HBgM',
                  timestamp: `${Math.floor(Date.now() / 1000)}`,
                  text: { body: 'hi doctor' },
                  type: 'text'
                }
              ]
            }
          }
        ]
      }
    ]
  };
  const r = await axios.post(`${BASE}/api/whatsapp/webhook`, payload, { headers: { 'Content-Type': 'application/json' } });
  return { status: r.status };
}

  function fmtErr(e) {
    if (!e) return { error: 'Unknown' };
    const r = e.response;
    return {
      error: e.message,
      status: r?.status,
      statusText: r?.statusText,
      data: r?.data || null
    };
  }

  (async () => {
    const out = {};
    try { out.translate = await testTranslate(); } catch (e) { out.translate = fmtErr(e); }
    try { out.tts = await testTTS(); } catch (e) { out.tts = fmtErr(e); }
    try { out.voice = await testVoicePing(); } catch (e) { out.voice = fmtErr(e); }
    try { out.sms = await testSmsWebhook(); } catch (e) { out.sms = fmtErr(e); }
    try { out.twilioWA = await testTwilioWhatsappWebhook(); } catch (e) { out.twilioWA = fmtErr(e); }
    try { out.whatsapp = await testWhatsappWebhook(); } catch (e) { out.whatsapp = fmtErr(e); }
    console.log(JSON.stringify(out, null, 2));
  })();
(async () => {
  const out = {};
  try { out.translate = await testTranslate(); } catch (e) { out.translate = { error: e.message }; }
  try { out.tts = await testTTS(); } catch (e) { out.tts = { error: e.message }; }
  try { out.voice = await testVoicePing(); } catch (e) { out.voice = { error: e.message }; }
  try { out.sms = await testSmsWebhook(); } catch (e) { out.sms = { error: e.message }; }
  try { out.twilioWA = await testTwilioWhatsappWebhook(); } catch (e) { out.twilioWA = { error: e.message }; }
  try { out.whatsapp = await testWhatsappWebhook(); } catch (e) { out.whatsapp = { error: e.message }; }
  console.log(JSON.stringify(out, null, 2));
})();
