jest.mock('../src/db/client', () => {
  const { mockPrisma } = require('./helpers/mocks');
  return {
    prisma: mockPrisma,
    connectDb: jest.fn(),
    disconnectDb: jest.fn(),
  };
});

jest.mock('../src/db/redis', () => ({
  getRedis: jest.fn(),
  connectRedis: jest.fn(),
  disconnectRedis: jest.fn(),
}));

const request = require('supertest');
const { createApp } = require('../src/app');
const { prisma } = require('../src/db/client');

describe('POST /keys', () => {
  const app = createApp();

  it('creates an API key with admin header', async () => {
    const res = await request(app)
      .post('/keys')
      .set('X-Admin-Key', 'test-admin-key')
      .send({ name: 'ci-key', tenantId: 'default' });

    expect(res.status).toBe(201);
    expect(res.body.key).toMatch(/^gw_/);
    expect(prisma.apiKey.create).toHaveBeenCalled();
  });
});
