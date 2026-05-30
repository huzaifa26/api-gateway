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

const request = require('supertest');
const { createApp } = require('../src/app');
const { TEST_API_KEY } = require('./helpers/mocks');
const { prisma } = require('../src/db/client');

describe('analytics routes', () => {
  const app = createApp();

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.usageLog.findMany.mockResolvedValue([
      {
        provider: 'groq',
        estimatedCostUsd: 0.01,
        totalTokens: 100,
        cached: false,
        createdAt: new Date(),
      },
      {
        provider: 'cache',
        estimatedCostUsd: 0,
        totalTokens: 0,
        cached: true,
        createdAt: new Date(),
      },
    ]);
    prisma.$queryRaw.mockResolvedValue([
      {
        date: new Date('2026-05-01'),
        requests: 2,
        tokens: 100,
        avg_latency_ms: 250,
        cache_hits: 1,
      },
    ]);
  });

  it('GET /analytics/cost returns cost breakdown', async () => {
    const res = await request(app)
      .get('/analytics/cost')
      .set('Authorization', `Bearer ${TEST_API_KEY}`);

    expect(res.status).toBe(200);
    expect(res.body.totalRequests).toBe(2);
    expect(res.body.byProvider.groq).toBeDefined();
  });

  it('GET /analytics/usage returns daily stats', async () => {
    const res = await request(app)
      .get('/analytics/usage?days=7')
      .set('Authorization', `Bearer ${TEST_API_KEY}`);

    expect(res.status).toBe(200);
    expect(res.body.periodDays).toBe(7);
    expect(res.body.daily).toHaveLength(1);
  });
});
