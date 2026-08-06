const db = require('./firebase');
const twilio = require('twilio');
const cron = require('node-cron');

function getTwilioClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) return null;
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

async function createReminder(reminder) {
  const ref = db.ref('reminders').push();
  const payload = { ...reminder, status: 'scheduled', createdAt: new Date().toISOString() };
  await ref.set(payload);
  return { id: ref.key, ...payload };
}

async function listReminders() {
  const snapshot = await db.ref('reminders').once('value');
  const val = snapshot.val() || {};
  return Object.entries(val).map(([id, data]) => ({ id, ...data }));
}

async function sendReminder(item) {
  const client = getTwilioClient();
  if (!client) return { ok: false, reason: 'Twilio not configured' };
  try {
    if (item.channel === 'whatsapp') {
      await client.messages.create({
        from: 'whatsapp:+14155238886',
        to: `whatsapp:${item.to}`,
        body: item.message
      });
    } else {
      await client.messages.create({
        from: process.env.TWILIO_PHONE_NUMBER,
        to: item.to,
        body: item.message
      });
    }
    await db.ref(`reminders/${item.id}`).update({ status: 'sent', sentAt: new Date().toISOString() });
    return { ok: true };
  } catch (e) {
    await db.ref(`reminders/${item.id}`).update({ status: 'failed', error: e.message });
    return { ok: false, error: e.message };
  }
}

// Run every minute: send due reminders
function startScheduler() {
  cron.schedule('* * * * *', async () => {
    try {
      const now = Date.now();
      const items = await listReminders();
      const due = items.filter(it => it.status === 'scheduled' && new Date(it.when).getTime() <= now);
      for (const it of due) {
        await sendReminder(it);
      }
    } catch (e) {
      // swallow
    }
  });
}

module.exports = { createReminder, listReminders, startScheduler };
