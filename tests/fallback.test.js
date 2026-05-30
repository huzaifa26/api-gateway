jest.mock('../src/providers/groq', () => ({
  isAvailable: jest.fn(),
  chatCompletions: jest.fn(),
}));

jest.mock('../src/providers/ollama', () => ({
  isAvailable: jest.fn(),
  chatCompletions: jest.fn(),
}));

jest.mock('../src/middleware/metrics', () => ({
  recordProviderRequest: jest.fn(),
}));

const groq = require('../src/providers/groq');
const ollama = require('../src/providers/ollama');
const { chatWithFallback } = require('../src/services/fallback');

describe('chatWithFallback', () => {
  let res;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      headersSent: false,
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      setHeader: jest.fn(),
    };
  });

  it('uses first available provider in chain', async () => {
    groq.isAvailable.mockResolvedValue(true);
    groq.chatCompletions.mockResolvedValue({
      data: { choices: [{ message: { content: 'ok' } }] },
      provider: 'groq',
    });

    const result = await chatWithFallback(
      { messages: [{ role: 'user', content: 'hi' }] },
      res,
      ['groq', 'ollama']
    );

    expect(result.provider).toBe('groq');
    expect(ollama.chatCompletions).not.toHaveBeenCalled();
  });

  it('falls back to ollama when groq is unavailable', async () => {
    groq.isAvailable.mockResolvedValue(false);
    ollama.isAvailable.mockResolvedValue(true);
    ollama.chatCompletions.mockResolvedValue({
      data: { choices: [{ message: { content: 'local' } }] },
      provider: 'ollama',
    });

    const result = await chatWithFallback(
      { messages: [{ role: 'user', content: 'hi' }] },
      res,
      ['groq', 'ollama']
    );

    expect(result.provider).toBe('ollama');
  });

  it('throws when all providers fail', async () => {
    groq.isAvailable.mockResolvedValue(false);
    ollama.isAvailable.mockResolvedValue(false);

    await expect(
      chatWithFallback(
        { messages: [{ role: 'user', content: 'hi' }] },
        res,
        ['groq', 'ollama']
      )
    ).rejects.toMatchObject({ status: 502 });
  });
});
