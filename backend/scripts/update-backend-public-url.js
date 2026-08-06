#!/usr/bin/env node
// Updates BACKEND_PUBLIC_URL in backend/.env using the current ngrok HTTPS tunnel
const fs = require('fs');
const path = require('path');
const axios = require('axios');

async function main() {
  const api = 'http://127.0.0.1:4040/api/tunnels';
  let tunnels;
  try {
    const { data } = await axios.get(api, { timeout: 2000 });
    tunnels = data;
  } catch (e) {
    console.error('❌ Could not reach ngrok API at http://127.0.0.1:4040. Is ngrok running?');
    console.error(e.message);
    process.exit(1);
  }
  const list = tunnels.tunnels || [];
  const https = list.find(t => t.public_url && t.public_url.startsWith('https://')) || list[0];
  if (!https) {
    console.error('❌ No active tunnels found. Start ngrok: `ngrok http 5000`');
    process.exit(1);
  }
  const url = https.public_url;
  const envPath = path.join(__dirname, '..', '.env');
  let envText = '';
  try {
    envText = fs.readFileSync(envPath, 'utf8');
  } catch (e) {
    console.error(`❌ Could not read .env at ${envPath}`);
    console.error(e.message);
    process.exit(1);
  }
  const lines = envText.split(/\r?\n/);
  let found = false;
  const out = lines.map(line => {
    if (line.startsWith('BACKEND_PUBLIC_URL=')) {
      found = true;
      return `BACKEND_PUBLIC_URL=${url}`;
    }
    return line;
  });
  if (!found) {
    out.push('');
    out.push(`# Added by update-backend-public-url.js on ${new Date().toISOString()}`);
    out.push(`BACKEND_PUBLIC_URL=${url}`);
  }
  fs.writeFileSync(envPath, out.join('\n'), 'utf8');
  console.log('✅ Updated BACKEND_PUBLIC_URL ->', url);
  console.log('Tip: run `npm run webhooks` to print full callback URLs.');
}

main();
