jest.mock('../src/db/client', () => {
  const { mockPrisma } = require('./helpers/mocks');
  return { prisma: mockPrisma, connectDb: jest.fn(), disconnectDb: jest.fn() };
});

const { processMessages, checkToxicity } = require('../src/services/guard');
const { prisma } = require('../src/db/client');

describe('prompt guard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    prisma.guardAuditLog.create.mockResolvedValue({});
  });

  it('blocks toxic prompts', async () => {
    expect(checkToxicity('you should kill yourself').toxic).toBe(true);

    await expect(
      processMessages(
        [{ role: 'user', content: 'you should kill yourself' }],
        'key-1'
      )
    ).rejects.toMatchObject({ status: 400 });
  });

  it('scrubs PII from messages', async () => {
    const result = await processMessages(
      [{ role: 'user', content: 'email me at test@example.com' }],
      'key-1'
    );
    expect(result[0].content).toContain('[EMAIL]');
    expect(prisma.guardAuditLog.create).toHaveBeenCalled();
  });
});
