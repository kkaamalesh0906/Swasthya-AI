const http = require('http');

function get(path) {
  return new Promise((resolve) => {
    const req = http.request({ hostname: '127.0.0.1', port: 5000, path, method: 'GET' }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode, body: data }));
    });
    req.on('error', (e) => resolve({ ok: false, status: 0, error: e.message }));
    req.end();
  });
}

async function run() {
  const checks = [
    ['/', '/'],
    ['health', '/health'],
    ['metrics', '/metrics'],
    ['alerts', '/api/alerts'],
    ['chat-test', '/api/chat/test'],
    ['outbreaks', '/api/outbreaks'],
    ['outbreaks-stats', '/api/outbreaks/stats'],
    ['outbreaks-faq', '/api/outbreaks/faq'],
    ['outbreaks-vax', '/api/outbreaks/vaccination'],
    ['outbreaks-live', '/api/outbreaks/live'],
    ['tts', '/api/tts?text=Hello&lang=hi'],
    ['emergency', '/api/emergency'],
    ['translate-detect', '/api/translate/detect?text=namaste']
  ];

  let pass = 0, fail = 0;
  for (const [name, path] of checks) {
    const res = await get(path);
    if (res.ok) {
      pass++;
      console.log(`✅ ${name} (${path}) => ${res.status}`);
    } else {
      fail++;
      console.log(`❌ ${name} (${path}) => ${res.status} ${res.error ? '- ' + res.error : ''}`);
    }
  }
  // Additional NLP analyze check (best-effort)
  const nlp = await get('/api/nlp/analyze?text=hello');
  if (nlp.ok) {
    pass++;
    console.log(`✅ nlp-analyze (/api/nlp/analyze) => ${nlp.status}`);
  } else {
    console.log(`ℹ️ nlp-analyze not available => ${nlp.status}`);
  }
  // Optional POST checks (intent/entities) using http module kept simple with GET-only in this script.
  // Try optional reminders endpoint
  const rem = await get('/api/reminders');
  if (rem.ok) {
    pass++;
    console.log(`✅ reminders (/api/reminders) => ${rem.status}`);
  } else {
    console.log(`ℹ️ reminders not available (likely Firebase disabled) => ${rem.status}`);
  }

  console.log(`\nSummary: PASS=${pass} FAIL=${fail}`);
  process.exit(fail ? 1 : 0);
}

run();
