jest.mock('../src/db/redis', () => {
  const { mockRedis } = require('./helpers/mocks');
  return { getRedis: () => mockRedis };
});

const { checkRateLimit } = require('../src/services/rateLimiter');
const { getRedis } = require('../src/db/redis');

describe('checkRateLimit', () => {
  const apiKey = { id: 'key-1', rateLimitPerMinute: 2 };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows requests under the limit', async () => {
    const redis = getRedis();
    redis.multi.mockReturnValue({
      zremrangebyscore: jest.fn().mockReturnThis(),
      zadd: jest.fn().mockReturnThis(),
      zcard: jest.fn().mockReturnThis(),
      pexpire: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 1],
        [null, 1],
      ]),
    });

    const result = await checkRateLimit(apiKey);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(1);
  });

  it('blocks requests over the limit', async () => {
    const redis = getRedis();
    redis.multi.mockReturnValue({
      zremrangebyscore: jest.fn().mockReturnThis(),
      zadd: jest.fn().mockReturnThis(),
      zcard: jest.fn().mockReturnThis(),
      pexpire: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 3],
        [null, 1],
      ]),
    });
    redis.zrange.mockResolvedValue(['entry', String(Date.now() - 1000)]);

    const result = await checkRateLimit(apiKey);
    expect(result.allowed).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
  });
});
