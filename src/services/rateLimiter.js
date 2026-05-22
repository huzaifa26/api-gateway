const { getRedis } = require('../db/redis');

const WINDOW_MS = 60_000;

async function checkRateLimit(apiKey) {
  const redis = getRedis();
  const key = `ratelimit:${apiKey.id}`;
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const limit = apiKey.rateLimitPerMinute || 60;

  const multi = redis.multi();
  multi.zremrangebyscore(key, 0, windowStart);
  multi.zadd(key, now, `${now}-${Math.random()}`);
  multi.zcard(key);
  multi.pexpire(key, WINDOW_MS);

  const results = await multi.exec();
  const count = results?.[2]?.[1] ?? 0;

  if (count > limit) {
    const oldest = await redis.zrange(key, 0, 0, 'WITHSCORES');
    const oldestTs = oldest?.[1] ? Number(oldest[1]) : now;
    const retryAfter = Math.ceil((oldestTs + WINDOW_MS - now) / 1000);
    return { allowed: false, retryAfter: Math.max(retryAfter, 1) };
  }

  return { allowed: true, remaining: Math.max(limit - count, 0) };
}

module.exports = { checkRateLimit };
