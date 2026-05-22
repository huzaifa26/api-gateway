const { Router } = require('express');
const { prisma } = require('../db/client');
const { generateApiKey } = require('../middleware/auth');

const router = Router();

router.post('/keys', async (req, res, next) => {
  try {
    const {
      name = 'default',
      tenantId = 'default',
      monthlyBudgetUsd = 10,
      rateLimitPerMinute = 60,
    } = req.body || {};

    const { raw, hash, prefix } = generateApiKey();

    const apiKey = await prisma.apiKey.create({
      data: {
        name,
        keyHash: hash,
        keyPrefix: prefix,
        tenantId,
        monthlyBudgetUsd,
        rateLimitPerMinute,
      },
    });

    res.status(201).json({
      id: apiKey.id,
      name: apiKey.name,
      tenantId: apiKey.tenantId,
      key: raw,
      keyPrefix: prefix,
      monthlyBudgetUsd: apiKey.monthlyBudgetUsd,
      rateLimitPerMinute: apiKey.rateLimitPerMinute,
      message: 'Store this key securely — it will not be shown again.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/keys', async (req, res, next) => {
  try {
    const keys = await prisma.apiKey.findMany({
      where: { tenantId: req.apiKey.tenantId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        tenantId: true,
        monthlyBudgetUsd: true,
        monthlySpendUsd: true,
        rateLimitPerMinute: true,
        createdAt: true,
      },
    });
    res.json({ keys });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
