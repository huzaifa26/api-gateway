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
const { client } = require('../src/providers/ollama');
const { prisma } = require('../src/db/client');

jest.mock('../src/providers/ollama', () => {
  const actual = jest.requireActual('../src/providers/ollama');
  return {
    ...actual,
    client: { get: jest.fn(), post: jest.fn() },
  };
});

describe('GET /health', () => {
  const app = createApp();

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
  });

  it('returns ok when dependencies are up', async () => {
    client.get.mockResolvedValue({ data: { models: [] } });

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.postgres).toBe('up');
    expect(res.body.redis).toBe('up');
  });

  it('returns degraded when Ollama is down', async () => {
    client.get.mockRejectedValue(new Error('down'));

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('degraded');
    expect(res.body.ollama).toBe('down');
  });
});
