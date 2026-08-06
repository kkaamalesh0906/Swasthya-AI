const http = require('http');

const options = {
  hostname: '127.0.0.1',
  port: 5000,
  path: '/api/emergency',
  method: 'GET'
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    console.log('BODY', data);
    try { console.log('JSON', JSON.parse(data)); } catch {}
  });
});

req.on('error', (e) => {
  console.error('Request error:', e.message);
});

req.end();
