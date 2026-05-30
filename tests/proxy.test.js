jest.mock('../src/db/client', () => {
  const { mockPrisma } = require('./helpers/mocks');
  return {
    prisma: mockPrisma,
    connectDb: jest.fn(),
    disconnectDb: jest.fn(),
  };
});

jest.mock('../src/db/redis', () => {
  const { mockRedis } = require('./helpers/mocks');
  return {
    getRedis: () => mockRedis,
    connectRedis: jest.fn(),
    disconnectRedis: jest.fn(),
  };
});

jest.mock('../src/services/cache', () => {
  const actual = jest.requireActual('../src/services/cache');
  return {
    ...actual,
    findSimilar: jest.fn(),
    store: jest.fn().mockResolvedValue(undefined),
  };
});

jest.mock('../src/services/fallback');
jest.mock('../src/services/guard');
jest.mock('../src/services/rateLimiter');
jest.mock('../src/services/usage');

const request = require('supertest');
const { createApp } = require('../src/app');
const { TEST_API_KEY } = require('./helpers/mocks');
const { chatWithFallback } = require('../src/services/fallback');
const { processMessages } = require('../src/services/guard');
const { checkRateLimit } = require('../src/services/rateLimiter');
const { findSimilar } = require('../src/services/cache');
const { logUsage } = require('../src/services/usage');

describe('POST /v1/chat/completions', () => {
  const app = createApp();

  beforeEach(() => {
    jest.clearAllMocks();
    processMessages.mockImplementation((msgs) => Promise.resolve(msgs));
    checkRateLimit.mockResolvedValue({ allowed: true, remaining: 59 });
    findSimilar.mockResolvedValue(null);
    logUsage.mockResolvedValue(0);
  });

  it('returns 401 without auth', async () => {
    const res = await request(app)
      .post('/v1/chat/completions')
      .send({ messages: [{ role: 'user', content: 'hi' }] });

    expect(res.status).toBe(401);
  });

  it('returns 400 when messages is missing', async () => {
    const res = await request(app)
      .post('/v1/chat/completions')
      .set('Authorization', `Bearer ${TEST_API_KEY}`)
      .send({ model: 'llama3' });

    expect(res.status).toBe(400);
    expect(chatWithFallback).not.toHaveBeenCalled();
  });

  it('returns 429 when rate limited', async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, retryAfter: 30 });

    const res = await request(app)
      .post('/v1/chat/completions')
      .set('Authorization', `Bearer ${TEST_API_KEY}`)
      .send({ messages: [{ role: 'user', content: 'hi' }] });

    expect(res.status).toBe(429);
    expect(res.headers['retry-after']).toBe('30');
  });

  it('forwards valid requests via fallback', async () => {
    chatWithFallback.mockImplementation(async (_body, res) => {
      res.status(200).json({
        choices: [{ message: { role: 'assistant', content: 'hi' } }],
      });
      return {
        provider: 'groq',
        data: {
          choices: [{ message: { role: 'assistant', content: 'hi' } }],
        },
        usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
      };
    });

    const res = await request(app)
      .post('/v1/chat/completions')
      .set('Authorization', `Bearer ${TEST_API_KEY}`)
      .send({ messages: [{ role: 'user', content: 'Hello' }] });

    expect(res.status).toBe(200);
    expect(chatWithFallback).toHaveBeenCalled();
    expect(logUsage).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'groq', cached: false })
    );
  });

  it('returns cached response on cache hit', async () => {
    findSimilar.mockResolvedValue({
      id: 'c1',
      responseText: 'cached answer',
      provider: 'groq',
    });

    const res = await request(app)
      .post('/v1/chat/completions')
      .set('Authorization', `Bearer ${TEST_API_KEY}`)
      .send({ messages: [{ role: 'user', content: 'Hello' }] });

    expect(res.status).toBe(200);
    expect(res.body.choices[0].message.content).toBe('cached answer');
    expect(res.headers['x-gateway-cache']).toBe('HIT');
    expect(chatWithFallback).not.toHaveBeenCalled();
    expect(logUsage).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'cache', cached: true })
    );
  });
});
