jest.mock('../src/db/client', () => {
  const { mockPrisma } = require('./helpers/mocks');
  return { prisma: mockPrisma };
});

jest.mock('../src/services/embedder', () => ({
  embed: jest.fn().mockResolvedValue(null),
  toVectorLiteral: jest.fn(),
}));

const { buildPromptText, toOpenAIResponse } = require('../src/services/cache');

describe('cache service', () => {
  it('buildPromptText joins role and content', () => {
    const text = buildPromptText([
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi' },
    ]);
    expect(text).toBe('user: Hello\nassistant: Hi');
  });

  it('toOpenAIResponse maps cached entry to OpenAI shape', () => {
    const data = toOpenAIResponse(
      { id: 'abc', responseText: 'cached answer', provider: 'groq' },
      'llama3'
    );
    expect(data.choices[0].message.content).toBe('cached answer');
    expect(data.model).toBe('llama3');
    expect(data.cached).toBe(true);
  });
});
