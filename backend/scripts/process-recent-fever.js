// Helper script to trigger the email poller /api/email/process-recent with a preset body
const http = require('http');

const payload = JSON.stringify({ limit: 3, includeSeen: true, subjectContains: 'fever' });

const req = http.request({
  hostname: '127.0.0.1',
  port: 5000,
  path: '/api/email/process-recent',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try { console.log('Response:', JSON.parse(data)); }
    catch { console.log('Raw:', data); }
  });
});

req.on('error', (err) => console.error('Request error:', err.message));
req.write(payload);
req.end();
