const groq = require('../providers/groq');
const ollama = require('../providers/ollama');
const metrics = require('../middleware/metrics');

const DEFAULT_CHAIN = ['groq', 'ollama'];

async function chatWithFallback(body, res, chain = DEFAULT_CHAIN) {
  const errors = [];

  for (const name of chain) {
    const provider = name === 'groq' ? groq : name === 'ollama' ? ollama : null;
    if (!provider) continue;

    try {
      const available = await provider.isAvailable();
      if (!available) {
        errors.push({ provider: name, message: 'unavailable' });
        continue;
      }

      const result = await provider.chatCompletions(body, res);
      metrics.recordProviderRequest(name, 'success');
      return { ...result, provider: name };
    } catch (err) {
      errors.push({ provider: name, message: err.message });
      metrics.recordProviderRequest(name, 'error');
      if (res.headersSent) {
        throw err;
      }
    }
  }

  const err = new Error(
    `All providers failed: ${errors.map((e) => `${e.provider}(${e.message})`).join(', ')}`
  );
  err.status = 502;
  err.errors = errors;
  throw err;
}

module.exports = { chatWithFallback, DEFAULT_CHAIN };
