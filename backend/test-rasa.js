const axios = require('axios');

const RASA_URL = process.env.RASA_URL || 'http://localhost:5005';
const sender = 'test-user-123';
const message = process.argv[2] || 'hello';

(async () => {
  try {
    const res = await axios.post(`${RASA_URL}/webhooks/rest/webhook`, { sender, message });
    console.log('Status:', res.status);
    console.log('Body:', JSON.stringify(res.data, null, 2));
  } catch (e) {
    console.error('Rasa request failed:', e.message);
    process.exit(1);
  }
})();
