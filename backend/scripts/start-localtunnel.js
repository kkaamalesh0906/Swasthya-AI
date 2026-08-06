// Starts a LocalTunnel to expose localhost:5000, updates BACKEND_PUBLIC_URL in .env, and prints webhooks
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

async function main() {
  // Lazy import localtunnel (ensures dependency present)
  let lt;
  try {
    lt = require('localtunnel');
  } catch (e) {
    console.error('Missing dependency: localtunnel. Run `npm install localtunnel` in backend folder.');
    process.exit(1);
  }

  const port = 5000;
  const subdomain = undefined; // you can set a custom subdomain here if available
  const tunnel = await lt({ port, subdomain });

  const url = tunnel.url;
  if (!url || !url.startsWith('https://')) {
    console.error('Failed to get HTTPS URL from LocalTunnel:', url);
  } else {
    console.log('✅ LocalTunnel started:', url);
    // Update .env BACKEND_PUBLIC_URL
    const envPath = path.join(__dirname, '..', '.env');
    const raw = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    const lines = raw.split(/\r?\n/);
    let found = false;
    const out = lines.map((line) => {
      if (line.trim().startsWith('BACKEND_PUBLIC_URL=')) {
        found = true;
        return `BACKEND_PUBLIC_URL=${url}`;
      }
      return line;
    });
    if (!found) out.push(`BACKEND_PUBLIC_URL=${url}`);
    fs.writeFileSync(envPath, out.join('\n'));
    console.log('🔧 Updated BACKEND_PUBLIC_URL in .env');
  }

  // Print webhook URLs
  try {
    require('./print-webhook-urls');
  } catch (_) {}

  console.log('ℹ️ Keep this process running to keep the tunnel active. Press Ctrl+C to stop.');
}

main().catch((e) => {
  console.error('start-localtunnel error:', e);
  process.exit(1);
});
