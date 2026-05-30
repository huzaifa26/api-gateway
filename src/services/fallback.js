const { getProvider } = require('../providers');
const metrics = require('../middleware/metrics');
const { selectModel } = require('./router');

const DEFAULT_CHAIN = ['groq', 'ollama'];

async function chatWithFallback(body, res, chain = DEFAULT_CHAIN) {
  const errors = [];

  for (const name of chain) {
    const provider = getProvider(name);
    if (!provider?.chatCompletions) continue;

    try {
      const available = await provider.isAvailable();
      if (!available) {
        errors.push({ provider: name, message: 'unavailable' });
        continue;
      }

      const providerBody = {
        ...body,
        model: selectModel(body.model, name),
      };
      const result = await provider.chatCompletions(providerBody, res);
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
