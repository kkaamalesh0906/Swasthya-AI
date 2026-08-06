#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const url = process.argv[2];
if (!url || !/^https?:\/\//i.test(url)) {
  console.error('Usage: node scripts/set-backend-public-url.js <https-url>');
  process.exit(1);
}

const envPath = path.join(__dirname, '..', '.env');
let envText = '';
try {
  envText = fs.readFileSync(envPath, 'utf8');
} catch (e) {
  console.error(`❌ Could not read .env at ${envPath}`);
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
  out.push(`# Added by set-backend-public-url.js on ${new Date().toISOString()}`);
  out.push(`BACKEND_PUBLIC_URL=${url}`);
}
fs.writeFileSync(envPath, out.join('\n'), 'utf8');
console.log('✅ Updated BACKEND_PUBLIC_URL ->', url);
console.log('Tip: run `npm run webhooks` to print full callback URLs.');
