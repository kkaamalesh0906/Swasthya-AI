// Firebase-backed report service (Realtime Database)
const db = require('./firebase');

function withTimeout(promise, timeoutMs, fallbackValue) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallbackValue), timeoutMs))
  ]);
}

async function addReport(report) {
  if (!db) {
    return { id: `local-${Date.now()}`, ...report };
  }
  const ref = db.ref('reports').push();
  await ref.set(report);
  return { id: ref.key, ...report };
}

async function getReports() {
  if (!db) {
    return [];
  }
  const snapshot = await withTimeout(db.ref('reports').once('value'), 3000, null);
  if (!snapshot) {
    return [];
  }
  const reports = snapshot.val() || {};
  // Convert object to array and sort by createdAt desc
  return Object.entries(reports)
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

module.exports = { addReport, getReports };
