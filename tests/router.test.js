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
});
