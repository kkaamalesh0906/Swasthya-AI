const http = require('http');

function req(method, path, body) {
  return new Promise((resolve) => {
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const opts = { hostname: '127.0.0.1', port: 5000, path, method, headers: { 'Content-Type': 'application/json' } };
    if (data) opts.headers['Content-Length'] = data.length;
    const r = http.request(opts, (res) => {
      let buf = '';
      res.on('data', (c) => (buf += c));
      res.on('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode, body: buf }));
    });
    r.on('error', (e) => resolve({ ok: false, status: 0, error: e.message }));
    if (data) r.write(data);
    r.end();
  });
}

(async () => {
  console.log('Listing existing reminders...');
  console.log(await req('GET', '/api/reminders'));

  console.log('Creating a new reminder in 1 minute...');
  const when = new Date(Date.now() + 60 * 1000).toISOString();
  const create = await req('POST', '/api/reminders', {
    to: "+919999999999",
    channel: "sms",
    message: "Drink water now!",
    when
  });
  console.log(create);

  console.log('Listing reminders again...');
  console.log(await req('GET', '/api/reminders'));
})();
