const crypto = require('crypto');

const TEST_API_KEY = 'gw_testkey';
const keyHash = crypto.createHash('sha256').update(TEST_API_KEY).digest('hex');

const mockApiKey = {
  id: 'key-1',
  name: 'test',
  keyHash,
  keyPrefix: 'gw_test',
  tenantId: 'default',
  monthlyBudgetUsd: 10,
  monthlySpendUsd: 0,
  rateLimitPerMinute: 60,
  createdAt: new Date(),
};

const mockPrisma = {
  apiKey: {
    findUnique: jest.fn().mockResolvedValue(mockApiKey),
    findMany: jest.fn().mockResolvedValue([mockApiKey]),
    create: jest.fn().mockImplementation(({ data }) =>
      Promise.resolve({
        id: 'new-key',
        ...data,
        monthlySpendUsd: 0,
        createdAt: new Date(),
      })
    ),
    update: jest.fn().mockResolvedValue(mockApiKey),
  },
  usageLog: {
    create: jest.fn().mockResolvedValue({}),
    findMany: jest.fn().mockResolvedValue([]),
  },
  promptCache: {
    create: jest.fn().mockResolvedValue({}),
    update: jest.fn().mockResolvedValue({}),
  },
  guardAuditLog: {
    create: jest.fn().mockResolvedValue({}),
  },
  $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  $queryRawUnsafe: jest.fn().mockResolvedValue([]),
  $executeRawUnsafe: jest.fn().mockResolvedValue(1),
  $transaction: jest.fn((ops) => Promise.all(ops)),
};

const mockRedis = {
  status: 'ready',
  connect: jest.fn().mockResolvedValue(undefined),
  ping: jest.fn().mockResolvedValue('PONG'),
  quit: jest.fn().mockResolvedValue(undefined),
  multi: jest.fn(() => ({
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
  })),
  zrange: jest.fn().mockResolvedValue([]),
};

module.exports = { mockApiKey, mockPrisma, mockRedis, TEST_API_KEY };
