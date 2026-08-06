const express = require('express');
const router = express.Router();

// Use Firebase-backed report service
const { addReport, getReports } = require('../services/reportService');

// Submit a new health report
// POST /api/reports
router.post('/', async (req, res) => {
  try {
    const { name, address, age, phone, problem, symptoms, userId } = req.body || {};
    if (!name || !address || !age || !phone || !(problem || symptoms)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const report = {
      name,
      address,
      age,
      phone,
      problem: problem || '',
      symptoms: symptoms || '',
      userId: userId || null,
      createdAt: new Date().toISOString()
    };
    const saved = await addReport(report);
    res.json({ success: true, report: saved });
  } catch (e) {
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

// List all reports (admin)
// GET /api/reports
router.get('/', async (req, res) => {
  try {
    const reports = await getReports();
    res.json(reports);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

module.exports = router;
