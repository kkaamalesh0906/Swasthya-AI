const express = require('express');
const router = express.Router();

// Utility: shuffle array
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Map priority -> severity (for components expecting severity)
const priorityToSeverity = {
  high: 'high',
  medium: 'medium',
  low: 'low'
};

// Pool of possible alerts/reminders
const POOL = [
  { type: 'vaccination', disease: 'COVID-19', message: 'COVID booster due based on your last record.', priority: 'medium' },
  { type: 'outbreak', disease: 'Dengue', message: 'Dengue cases rising in your area. Avoid stagnant water.', priority: 'high' },
  { type: 'seasonal', disease: 'Flu', message: 'Get your seasonal flu shot this month.', priority: 'low' },
  { type: 'hygiene', disease: 'General', message: 'Wash hands for 20 seconds before meals.', priority: 'low' },
  { type: 'hydration', disease: 'General', message: 'Drink 8 glasses of water today.', priority: 'low' },
  { type: 'bp', disease: 'Hypertension', message: 'Time to check your blood pressure this week.', priority: 'medium' },
  { type: 'diabetes', disease: 'Diabetes', message: 'Monitor fasting sugar tomorrow morning.', priority: 'medium' },
  { type: 'heart', disease: 'Cardio', message: 'Walk 30 minutes today for heart health.', priority: 'low' },
  { type: 'sleep', disease: 'Wellness', message: 'Target 7–8 hours of sleep tonight.', priority: 'low' },
  { type: 'nutrition', disease: 'Wellness', message: 'Add one serving of fruits and veggies to your meals.', priority: 'low' }
];

// Get health alerts (randomized per request so refresh shows new reminders)
router.get('/', (req, res) => {
  try {
    const now = new Date();
    // Choose 2–4 random items each request
    const count = 2 + Math.floor(Math.random() * 3);
    const items = shuffle(POOL).slice(0, count).map((base, idx) => ({
      id: `${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
      type: base.type,
      message: base.message,
      priority: base.priority,
      // for HealthAlerts component compatibility
      severity: priorityToSeverity[base.priority] || 'medium',
      disease: base.disease,
      timestamp: now.toISOString(),
      // for Dashboard compatibility
      date: now.toLocaleDateString()
    }));
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: 'Failed to build alerts' });
  }
});

module.exports = router;