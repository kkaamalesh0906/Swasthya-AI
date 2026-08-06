const path = require('path');
const fs = require('fs');
const csv = require('csvtojson');

// Simple in-memory cache with TTL
const cache = new Map(); // key -> { data, expires }
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

function withCache(key, loader, ttlMs = DEFAULT_TTL_MS) {
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return Promise.resolve(cached.data);
  return loader().then((data) => {
    cache.set(key, { data, expires: now + ttlMs });
    return data;
  });
}

function rootFile(...segments) {
  // CSVs live at repo root. From backend/, go one level up.
  return path.resolve(__dirname, '..', '..', ...segments);
}

async function loadCsv(fileName) {
  const filePath = rootFile(fileName);
  if (!fs.existsSync(filePath)) return [];
  return csv({ trim: true }).fromFile(filePath);
}

async function getOutbreaks() {
  return withCache('outbreaks', () => loadCsv('outbreak.csv'));
}

async function getVaccinationSchedule() {
  return withCache('vaccination', () => loadCsv('vaccination.csv'));
}

async function getHealthFaq() {
  return withCache('healthfaq', () => loadCsv('healthfaq.csv'));
}

module.exports = {
  getOutbreaks,
  getVaccinationSchedule,
  getHealthFaq,
};
