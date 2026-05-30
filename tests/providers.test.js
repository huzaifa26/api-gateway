const config = require('../src/config');
const anthropic = require('../src/providers/anthropic');

describe('provider helpers', () => {
  it('openai is unavailable without API key', async () => {
    const openai = require('../src/providers/openai');
    const prev = config.openai.apiKey;
    config.openai.apiKey = '';
    expect(await openai.isAvailable()).toBe(false);
    config.openai.apiKey = prev;
  });

  it('anthropic converts messages and responses', () => {
    const { system, messages } = anthropic.toAnthropicMessages([
      { role: 'system', content: 'Be brief' },
      { role: 'user', content: 'Hi' },
    ]);
    expect(system).toBe('Be brief');
    expect(messages).toEqual([{ role: 'user', content: 'Hi' }]);

    const { data } = anthropic.toOpenAIFormat(
      {
        id: 'msg_1',
        model: 'claude-3-5-haiku-20241022',
        content: [{ type: 'text', text: 'Hello!' }],
        usage: { input_tokens: 5, output_tokens: 3 },
      },
      'claude-3-5-haiku-20241022'
    );
    expect(data.choices[0].message.content).toBe('Hello!');
    expect(data.usage.total_tokens).toBe(8);
  });
});
