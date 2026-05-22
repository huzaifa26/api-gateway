const { Router } = require('express');
const config = require('../config');
const { client: ollamaClient } = require('../providers/ollama');
const { getRedis } = require('../db/redis');
const { prisma } = require('../db/client');

const router = Router();

router.get('/health', async (_req, res) => {
  let ollama = 'unknown';
  let postgres = 'unknown';
  let redis = 'unknown';

  try {
    await ollamaClient.get('/api/tags', { timeout: 3000 });
    ollama = 'up';
  } catch {
    ollama = 'down';
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    postgres = 'up';
  } catch {
    postgres = 'down';
  }

  try {
    const r = getRedis();
    if (r.status !== 'ready') await r.connect();
    await r.ping();
    redis = 'up';
  } catch {
    redis = 'down';
  }

  const coreUp = postgres === 'up' && redis === 'up';
  const status = coreUp ? (ollama === 'up' ? 'ok' : 'degraded') : 'unhealthy';

  res.status(status === 'unhealthy' ? 503 : status === 'degraded' ? 200 : 200).json({
    status,
    gateway: 'up',
    ollama,
    postgres,
    redis,
    model: config.ollama.model,
  });
});

module.exports = router;
