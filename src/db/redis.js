const Redis = require('ioredis');
const config = require('../config');

let redis;

function getRedis() {
  if (!redis) {
    redis = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });
  }
  return redis;
}

async function connectRedis() {
  const client = getRedis();
  if (client.status !== 'ready' && client.status !== 'connecting') {
    await client.connect();
  }
  return client;
}

async function disconnectRedis() {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}

module.exports = { getRedis, connectRedis, disconnectRedis };
