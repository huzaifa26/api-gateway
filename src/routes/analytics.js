const { Router } = require('express');
const { getCostAnalytics, getUsageAnalytics } = require('../services/usage');

const router = Router();

router.get('/analytics/cost', async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await getCostAnalytics(req.apiKey.id, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/analytics/usage', async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 30;
    const data = await getUsageAnalytics(req.apiKey.id, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
