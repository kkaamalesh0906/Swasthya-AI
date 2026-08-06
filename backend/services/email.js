const nodemailer = require('nodemailer');

function getTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT) {
    console.warn('SMTP not configured; email features disabled.');
    return null;
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
  });
  return transporter;
}

async function sendEmail({ to, subject, text, html, from }) {
  const transporter = getTransport();
  if (!transporter) return { ok: false, error: 'smtp-not-configured' };
  const mailFrom = from || process.env.EMAIL_FROM || process.env.SMTP_USER;
  const info = await transporter.sendMail({ from: mailFrom, to, subject, text, html });
  return { ok: true, messageId: info.messageId };
}

module.exports = { getTransport, sendEmail };
