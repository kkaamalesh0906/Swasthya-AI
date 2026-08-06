// Firebase-backed report service (Realtime Database)
const db = require('./firebase');

async function addReport(report) {
  const ref = db.ref('reports').push();
  await ref.set(report);
  return { id: ref.key, ...report };
}

async function getReports() {
  const snapshot = await db.ref('reports').once('value');
  const reports = snapshot.val() || {};
  // Convert object to array and sort by createdAt desc
  return Object.entries(reports)
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

module.exports = { addReport, getReports };
