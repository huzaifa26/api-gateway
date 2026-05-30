const {
  isComplexPrompt,
  isBudgetExhausted,
  selectProviderChain,
} = require('../src/services/router');

describe('smart router', () => {
  const apiKey = { monthlySpendUsd: 0, monthlyBudgetUsd: 10 };

  it('detects complex code prompts', () => {
    const messages = [
      { role: 'user', content: '```js\nfunction solve() {}\n```' },
    ];
    expect(isComplexPrompt(messages)).toBe(true);
  });

  it('forces ollama when budget exhausted', () => {
    const exhausted = { monthlySpendUsd: 10, monthlyBudgetUsd: 10 };
    expect(isBudgetExhausted(exhausted)).toBe(true);
    expect(selectProviderChain(exhausted, [])).toEqual(['ollama']);
  });

  it('uses groq first for normal prompts', () => {
    const messages = [{ role: 'user', content: 'hello' }];
    expect(selectProviderChain(apiKey, messages)).toEqual(['groq', 'ollama']);
  });

  it('maps gateway default model to provider-specific models', () => {
    const { selectModel } = require('../src/services/router');
    expect(selectModel('llama3', 'groq')).toBe('llama-3.1-8b-instant');
    expect(selectModel('llama3', 'ollama')).toBe('llama3');
    expect(selectModel(undefined, 'groq')).toBe('llama-3.1-8b-instant');
  });

  it('prefers openai for complex prompts when configured', () => {
    const config = require('../src/config');
    const prev = config.openai.apiKey;
    config.openai.apiKey = 'sk-test';
    const messages = [
      { role: 'user', content: '```python\ndef integrate(x): pass\n```' },
    ];
    expect(selectProviderChain(apiKey, messages)).toEqual([
      'openai',
      'groq',
      'ollama',
    ]);
    config.openai.apiKey = prev;
  });
});
