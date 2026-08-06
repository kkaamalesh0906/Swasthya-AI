const db = require('./firebase');

function withTimeout(promise, timeoutMs = 3000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('firebase-timeout')), timeoutMs))
  ]);
}

function isEnabled() {
  return !!process.env.FIREBASE_DATABASE_URL && !!db;
}

async function addEntry(userId, userText, aiText, timestamp = new Date().toISOString()) {
  if (!isEnabled()) throw new Error('Chat history service not enabled');
  const ref = db.ref(`chatHistories/${userId}`).push();
  const payload = {
    user: userText,
    ai: aiText,
    timestamp,
    timestampMs: Date.now()
  };
  await withTimeout(ref.set(payload));
  return { id: ref.key, ...payload };
}

async function getUserHistory(userId, limit = 25) {
  if (!isEnabled()) throw new Error('Chat history service not enabled');
  const snap = await withTimeout(db
    .ref(`chatHistories/${userId}`)
    .orderByChild('timestampMs')
    .limitToLast(limit)
    .once('value'));
  const val = snap.val() || {};
  const items = Object.entries(val).map(([id, data]) => ({ id, ...data }));
  // ensure ascending by time
  items.sort((a, b) => (a.timestampMs || 0) - (b.timestampMs || 0));
  return items;
}

async function getRecentAcrossUsers(limit = 25) {
  if (!isEnabled()) throw new Error('Chat history service not enabled');
  const snap = await withTimeout(db.ref('chatHistories').once('value'));
  const val = snap.val() || {};
  const items = [];
  for (const [userId, history] of Object.entries(val)) {
    Object.entries(history || {}).forEach(([id, data]) => {
      items.push({ id, userId, ...data });
    });
  }
  items.sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
  return items.slice(0, limit);
}

module.exports = { isEnabled, addEntry, getUserHistory, getRecentAcrossUsers };
