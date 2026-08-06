const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const dataPath = path.resolve(__dirname, '..', 'data', 'facilities.json');
let facilities = [];
try {
  facilities = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} catch (e) {
  facilities = [];
}

// GET /api/facilities?state=&district=&q=
router.get('/', (req, res) => {
  const { state, district, q } = req.query;
  let items = facilities.slice();
  if (state) items = items.filter(x => x.state.toLowerCase() === state.toLowerCase());
  if (district) items = items.filter(x => x.district.toLowerCase() === district.toLowerCase());
  if (q) {
    const s = q.toLowerCase();
    items = items.filter(x => x.name.toLowerCase().includes(s) || (x.address||'').toLowerCase().includes(s));
  }
  res.json({ count: items.length, items });
});

module.exports = router;
