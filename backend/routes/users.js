const express = require('express');
const router = express.Router();

// Get user profile
router.get('/profile', (req, res) => {
  res.json({ message: 'User profile endpoint' });
});


// Get health data for a user


const db = require('../services/firebase');

// Get health data for a user from Realtime Database
router.get('/:id/health', async (req, res) => {
  const userId = req.params.id;
  try {
    const snapshot = await db.ref(`users/${userId}/health`).once('value');
    const data = snapshot.val();
    if (!data) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({
      healthScore: data.healthScore || null,
      bmi: data.bmi || null,
      lastCheckup: data.lastCheckup || null,
      nextAppointment: data.nextAppointment || null,
      bloodPressure: data.bloodPressure || null,
      heartRate: data.heartRate || null,
      weight: data.weight || null,
      height: data.height || null,
      bodyTemperature: data.bodyTemperature || null
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch health data' });
  }
});

module.exports = router;