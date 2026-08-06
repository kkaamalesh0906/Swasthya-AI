// Send a test email using configured SMTP
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { sendEmail } = require('../services/email');

async function main() {
  const to = process.argv[2] || process.env.TEST_EMAIL_TO || process.env.SMTP_USER;
  if (!to) {
    console.error('Usage: node scripts/test-email.js <to-email>');
    process.exit(1);
  }
  try {
    const subject = 'Swasthya AI SMTP test';
    const text = 'Hello! This is a test email from Swasthya AI backend.';
    const r = await sendEmail({ to, subject, text });
    console.log('RESULT:', r);
    if (r && r.ok) {
      console.log('✅ Email send OK. messageId:', r.messageId);
      process.exit(0);
    } else {
      console.error('❌ Email send failed:', r);
      process.exit(2);
    }
  } catch (e) {
    console.error('❌ Error sending email:', e.message || e);
    process.exit(3);
  }
}

main();
